import { useEffect, useMemo, useState } from "react";
import AlertFeed from "../components/AlertFeed";
import AlertForm from "../components/AlertForm";
import GeofenceForm from "../components/GeofenceForm";
import LocationUpdateForm from "../components/LocationUpdateForm";
import MapPanel from "../components/MapPanel";
import VehicleForm from "../components/VehicleForm";
import { alertApi, geofenceApi, vehicleApi, violationApi } from "../services/api";
import type { AlertMessage, AlertRule, Geofence, Vehicle, Violation } from "../types";
import { formatTimestamp } from "../utils/geo";

export default function DashboardPage() {
    const [geofences, setGeofences] = useState<Geofence[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [alerts, setAlerts] = useState<AlertRule[]>([]);
    const [violations, setViolations] = useState<Violation[]>([]);
    const [vehicleLocations, setVehicleLocations] = useState<Record<string, { latitude: number; longitude: number } | null>>({});
    const [alertsFeed, setAlertsFeed] = useState<AlertMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [creatingGeofence, setCreatingGeofence] = useState(false);
    const [creatingVehicle, setCreatingVehicle] = useState(false);
    const [configuringAlert, setConfiguringAlert] = useState(false);
    const [updatingLocation, setUpdatingLocation] = useState(false);
    const [filterCategory, setFilterCategory] = useState("all");

    const visibleGeofences = useMemo(() => {
        if (filterCategory === "all") return geofences;
        return geofences.filter((geofence) => geofence.category === filterCategory);
    }, [filterCategory, geofences]);

    const fetchDashboard = async () => {
        setLoading(true);
        try {
            const [geofenceResponse, vehicleResponse, alertsResponse, violationResponse] = await Promise.all([
                geofenceApi.list(filterCategory === "all" ? undefined : filterCategory),
                vehicleApi.list(),
                alertApi.list(),
                violationApi.list({ limit: 20 }),
            ]);

            setGeofences(geofenceResponse.geofences || []);
            setVehicles(vehicleResponse.vehicles || []);
            setAlerts(alertsResponse.alerts || []);
            setViolations(violationResponse.violations || []);

            const locationEntries = await Promise.all(
                (vehicleResponse.vehicles || []).map(async (vehicle) => {
                    try {
                        const result = await vehicleApi.getLocation(vehicle.id);
                        return [vehicle.id, result.current_location ? { latitude: result.current_location.latitude, longitude: result.current_location.longitude } : null] as const;
                    } catch {
                        return [vehicle.id, null] as const;
                    }
                })
            );

            setVehicleLocations(Object.fromEntries(locationEntries));
        } catch (error) {
            console.error(error);
            alert(error instanceof Error ? error.message : "Failed to load dashboard");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchDashboard();
    }, [filterCategory]);

    useEffect(() => {
        const websocketUrl = `ws://localhost:5000/ws/alerts`;
        const socket = new WebSocket(websocketUrl);

        socket.addEventListener("message", (event) => {
            const payload = JSON.parse(event.data);
            if (payload && payload.event_id) {
                setAlertsFeed((current) => [payload, ...current].slice(0, 10));
            }
        });

        socket.addEventListener("error", () => {
            console.warn("WebSocket connection not available yet");
        });

        return () => socket.close();
    }, []);

    const handleCreateGeofence = async (payload: { name: string; description: string; category: string; coordinates: number[][] }) => {
        setCreatingGeofence(true);
        try {
            await geofenceApi.create({
                name: payload.name,
                description: payload.description,
                category: payload.category as any,
                coordinates: payload.coordinates,
            });
            await fetchDashboard();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to create geofence");
        } finally {
            setCreatingGeofence(false);
        }
    };

    const handleCreateVehicle = async (payload: { vehicle_number: string; driver_name: string; vehicle_type: string; phone: string }) => {
        setCreatingVehicle(true);
        try {
            await vehicleApi.create(payload);
            await fetchDashboard();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to register vehicle");
        } finally {
            setCreatingVehicle(false);
        }
    };

    const handleCreateAlert = async (payload: { geofence_id: string; vehicle_id?: string; event_type: "entry" | "exit" | "both" }) => {
        setConfiguringAlert(true);
        try {
            await alertApi.configure(payload);
            await fetchDashboard();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to configure alert");
        } finally {
            setConfiguringAlert(false);
        }
    };

    const handleLocationUpdate = async (payload: { vehicle_id: string; latitude: number; longitude: number; timestamp: string }) => {
        setUpdatingLocation(true);
        try {
            await vehicleApi.updateLocation(payload);
            await fetchDashboard();
        } catch (error) {
            alert(error instanceof Error ? error.message : "Unable to update vehicle location");
        } finally {
            setUpdatingLocation(false);
        }
    };

    return (
        <div className="app-shell">
            <header className="topbar">
                <div>
                    <p className="eyebrow">Fleet monitoring</p>
                    <h1>Geofence Control Center</h1>
                </div>
                <div className="badge">Live dashboard</div>
            </header>

            <section className="stats-grid">
                <div className="stat-card">
                    <span>Geofences</span>
                    <strong>{geofences.length}</strong>
                </div>
                <div className="stat-card">
                    <span>Vehicles</span>
                    <strong>{vehicles.length}</strong>
                </div>
                <div className="stat-card">
                    <span>Alerts</span>
                    <strong>{alerts.length}</strong>
                </div>
                <div className="stat-card">
                    <span>Violations</span>
                    <strong>{violations.length}</strong>
                </div>
            </section>

            {loading ? (
                <div className="panel loading-panel">Loading dashboard...</div>
            ) : (
                <>
                    <div className="toolbar-row">
                        <label>
                            Filter geofences
                            <select value={filterCategory} onChange={(event) => setFilterCategory(event.target.value)}>
                                <option value="all">All</option>
                                <option value="delivery_zone">Delivery Zone</option>
                                <option value="restricted_zone">Restricted Zone</option>
                                <option value="toll_zone">Toll Zone</option>
                                <option value="customer_area">Customer Area</option>
                            </select>
                        </label>
                    </div>

                    <section className="content-grid">
                        <div className="left-column">
                            <MapPanel geofences={visibleGeofences} vehicles={vehicles} vehicleLocations={vehicleLocations} />

                            <div className="panel">
                                <div className="panel-header">
                                    <h3>Geofences</h3>
                                </div>

                                <div className="list-stack">
                                    {visibleGeofences.map((geofence) => (
                                        <div key={geofence.id} className="list-item">
                                            <div>
                                                <strong>{geofence.name}</strong>
                                                <div className="meta">{geofence.category}</div>
                                            </div>
                                            <span className="tag">{geofence.coordinates.length} points</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="right-column">
                            <AlertFeed alerts={alertsFeed} />
                            <GeofenceForm onCreate={handleCreateGeofence} submitting={creatingGeofence} />
                            <VehicleForm onCreate={handleCreateVehicle} submitting={creatingVehicle} />
                            <LocationUpdateForm vehicles={vehicles} onSubmit={handleLocationUpdate} submitting={updatingLocation} />
                            <AlertForm geofences={geofences} vehicles={vehicles} onCreate={handleCreateAlert} submitting={configuringAlert} />
                        </div>
                    </section>

                    <section className="bottom-grid">
                        <div className="panel">
                            <div className="panel-header">
                                <h3>Configured Alerts</h3>
                            </div>

                            <div className="list-stack">
                                {alerts.length ? alerts.map((alert) => (
                                    <div key={alert.alert_id} className="list-item">
                                        <div>
                                            <strong>{alert.geofence_name || alert.geofence_id}</strong>
                                            <div className="meta">
                                                {alert.vehicle_number ? `${alert.vehicle_number} · ` : "All vehicles · "}
                                                {alert.event_type}
                                            </div>
                                        </div>
                                        <span className="tag">{alert.status}</span>
                                    </div>
                                )) : <p className="empty-text">No alert rules configured.</p>}
                            </div>
                        </div>

                        <div className="panel">
                            <div className="panel-header">
                                <h3>Violation History</h3>
                            </div>

                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Vehicle</th>
                                            <th>Geofence</th>
                                            <th>Event</th>
                                            <th>Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {violations.map((entry) => (
                                            <tr key={entry.id}>
                                                <td>{entry.vehicle_number}</td>
                                                <td>{entry.geofence_name}</td>
                                                <td>{entry.event_type}</td>
                                                <td>{formatTimestamp(entry.timestamp)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
