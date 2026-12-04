import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Bell, CircleAlert, MapPin, MapPinned, SlidersHorizontal, Trash2, Truck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import AlertFeed from "../components/AlertFeed";
import AlertForm from "../components/AlertForm";
import GeofenceForm from "../components/GeofenceForm";
import LocationUpdateForm from "../components/LocationUpdateForm";
import MapPanel from "../components/MapPanel";
import VehicleForm from "../components/VehicleForm";
import { ALERT_WEBSOCKET_URL, alertApi, geofenceApi, vehicleApi, violationApi } from "../services/api";
import type { AlertEventType, AlertMessage, AlertRule, Geofence, GeofenceCategory, Vehicle, Violation } from "../types";
import { formatTimestamp } from "../utils/geo";

type PageView = "dashboard" | "vehicles" | "geofences" | "alerts" | "violations" | "reports" | "settings";
const categoryLabels: Record<string, string> = { delivery_zone: "Delivery Zone", restricted_zone: "Restricted Area", toll_zone: "Toll Zone", customer_area: "Customer Area" };

function StatCard({ label, value, note, Icon, tone }: { label: string; value: number; note: string; Icon: LucideIcon; tone: string }) {
    return <article className="stat-card"><span className={`stat-icon ${tone}`}><Icon size={22} /></span><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div></article>;
}

function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
    return <div className="section-title"><h2>{title}</h2>{action}</div>;
}

function EmptyState({ children }: { children: React.ReactNode }) { return <div className="empty-state">{children}</div>; }

export default function FleetViews({ view }: { view: PageView }) {
    const [geofences, setGeofences] = useState<Geofence[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [alerts, setAlerts] = useState<AlertRule[]>([]);
    const [violations, setViolations] = useState<Violation[]>([]);
    const [vehicleLocations, setVehicleLocations] = useState<Record<string, { latitude: number; longitude: number } | null>>({});
    const [alertsFeed, setAlertsFeed] = useState<AlertMessage[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [creatingGeofence, setCreatingGeofence] = useState(false);
    const [creatingVehicle, setCreatingVehicle] = useState(false);
    const [configuringAlert, setConfiguringAlert] = useState(false);
    const [updatingLocation, setUpdatingLocation] = useState(false);
    const [selectedGeofenceId, setSelectedGeofenceId] = useState<string | null>(null);
    const [deletingGeofenceId, setDeletingGeofenceId] = useState<string | null>(null);
    const [settingsSaved, setSettingsSaved] = useState(false);
    const selectedGeofences = useMemo(() => geofences.filter((item) => item.id === selectedGeofenceId), [geofences, selectedGeofenceId]);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setErrorMessage("");
        try {
            const [fences, fleet, rules, events] = await Promise.all([
                geofenceApi.list(), vehicleApi.list(), alertApi.list(), violationApi.list({ limit: 50 }),
            ]);
            const loadedGeofences = fences.geofences || [];
            const loadedVehicles = fleet.vehicles || [];
            setGeofences(loadedGeofences);
            setSelectedGeofenceId((current) => current && loadedGeofences.some((geofence) => geofence.id === current)
                ? current
                : loadedGeofences[0]?.id ?? null);
            setVehicles(loadedVehicles);
            setAlerts(rules.alerts || []);
            setViolations(events.violations || []);
            const locations = await Promise.all(loadedVehicles.map(async (vehicle) => {
                try {
                    const result = await vehicleApi.getLocation(vehicle.id);
                    return [vehicle.id, result.current_location ? { latitude: result.current_location.latitude, longitude: result.current_location.longitude } : null] as const;
                } catch { return [vehicle.id, null] as const; }
            }));
            setVehicleLocations(Object.fromEntries(locations));
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "Unable to load fleet data.");
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { void loadDashboard(); }, [loadDashboard]);
    useEffect(() => {
        let socket: WebSocket | null = null;
        let reconnectTimer: number | undefined;
        let reconnectAttempt = 0;
        let disposed = false;

        const connect = () => {
            if (disposed) return;
            socket = new WebSocket(ALERT_WEBSOCKET_URL);
            socket.addEventListener("open", () => { reconnectAttempt = 0; });
            socket.addEventListener("message", (event) => {
                try {
                    const payload = JSON.parse(event.data) as AlertMessage;
                    if (payload?.event_id && (payload.event_type === "entry" || payload.event_type === "exit")) {
                        setAlertsFeed((current) => [payload, ...current.filter((item) => item.event_id !== payload.event_id)].slice(0, 10));
                    }
                } catch {
                    console.warn("Ignored an invalid message from the alert stream.");
                }
            });
            socket.addEventListener("close", () => {
                if (disposed) return;
                const delay = Math.min(1000 * 2 ** reconnectAttempt, 30000);
                reconnectAttempt = Math.min(reconnectAttempt + 1, 5);
                reconnectTimer = window.setTimeout(connect, delay);
            });
            socket.addEventListener("error", () => socket?.close());
        };

        connect();
        return () => {
            disposed = true;
            if (reconnectTimer !== undefined) window.clearTimeout(reconnectTimer);
            socket?.close();
        };
    }, []);

    const createGeofence = async (payload: { name: string; description: string; category: GeofenceCategory; coordinates: number[][] }) => {
        setCreatingGeofence(true);
        try { await geofenceApi.create(payload); await loadDashboard(); }
        catch (error) { setErrorMessage(error instanceof Error ? error.message : "Unable to create geofence."); }
        finally { setCreatingGeofence(false); }
    };
    const createVehicle = async (payload: { vehicle_number: string; driver_name: string; vehicle_type: string; phone: string }) => {
        setCreatingVehicle(true);
        try { await vehicleApi.create(payload); await loadDashboard(); }
        catch (error) { setErrorMessage(error instanceof Error ? error.message : "Unable to register vehicle."); }
        finally { setCreatingVehicle(false); }
    };
    const createAlert = async (payload: { geofence_id: string; vehicle_id?: string; event_type: AlertEventType }) => {
        setConfiguringAlert(true);
        try { await alertApi.configure(payload); await loadDashboard(); }
        catch (error) { setErrorMessage(error instanceof Error ? error.message : "Unable to configure alert."); }
        finally { setConfiguringAlert(false); }
    };
    const updateLocation = async (payload: { vehicle_id: string; latitude: number; longitude: number; timestamp: string }) => {
        setUpdatingLocation(true);
        try { await vehicleApi.updateLocation(payload); await loadDashboard(); }
        catch (error) { setErrorMessage(error instanceof Error ? error.message : "Unable to update location."); }
        finally { setUpdatingLocation(false); }
    };

    const deleteGeofence = async (geofence: Geofence) => {
        const confirmed = window.confirm(`Delete geofence "${geofence.name}"? This will also remove its related events and alert rules.`);
        if (!confirmed) return;

        setDeletingGeofenceId(geofence.id);
        setErrorMessage("");
        try {
            await geofenceApi.delete(geofence.id);
            await loadDashboard();
        } catch (error) {
            setErrorMessage(error instanceof Error ? error.message : "Unable to delete geofence.");
        } finally {
            setDeletingGeofenceId(null);
        }
    };

    const geofenceTable = (rows: Geofence[]) => <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Category</th><th>Points</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.id}><td><span className="table-name"><span className="pin-dot"><MapPin size={13} /></span>{item.name}</span></td><td>{categoryLabels[item.category] || item.category}</td><td>{item.coordinates?.length ?? 0}</td><td><span className="status-label"><i />Active</span></td><td><span className="row-action" aria-hidden="true">···</span></td></tr>)}</tbody>
    </table>{!rows.length && <EmptyState>No geofences to display.</EmptyState>}</div>;
    const alertTable = (rows: AlertRule[]) => <div className="table-wrap"><table>
        <thead><tr><th>Geofence</th><th>Vehicle</th><th>Event</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.alert_id}><td>{item.geofence_name || item.geofence_id}</td><td>{item.vehicle_number || "All vehicles"}</td><td className="capitalize">{item.event_type}</td><td><span className={`status-label ${item.status !== "active" ? "muted" : ""}`}><i />{item.status}</span></td><td><button className="row-action" type="button" aria-label="Alert actions">···</button></td></tr>)}</tbody>
    </table>{!rows.length && <EmptyState>No alert rules configured.</EmptyState>}</div>;
    const violationTable = (rows: Violation[]) => <div className="table-wrap"><table>
        <thead><tr><th>Vehicle</th><th>Geofence</th><th>Event</th><th>Time</th><th>Location</th></tr></thead>
        <tbody>{rows.map((item) => <tr key={item.id}><td className="strong-cell">{item.vehicle_number}</td><td>{item.geofence_name}</td><td><span className={`event-label ${item.event_type}`}>{item.event_type}</span></td><td>{formatTimestamp(item.timestamp)}</td><td>{item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}</td></tr>)}</tbody>
    </table>{!rows.length && <EmptyState>No violations recorded for this period.</EmptyState>}</div>;

    if (loading) return <div className="page-content"><div className="panel loading-panel">Loading fleet data...</div></div>;

    return <div className="page-content">
        {errorMessage && <div className="notice notice-error" role="status">{errorMessage}</div>}
        {view === "dashboard" && <>
            <section className="stats-grid">
                <StatCard label="Geofences" value={geofences.length} note="Active geofences" Icon={MapPin} tone="blue" />
                <StatCard label="Vehicles" value={vehicles.length} note="Registered vehicles" Icon={Truck} tone="blue" />
                <StatCard label="Alerts" value={alerts.length} note="In the last 24 hours" Icon={Bell} tone="red" />
                <StatCard label="Violations" value={violations.length} note="In the last 24 hours" Icon={CircleAlert} tone="orange" />
            </section>
            <section className="overview-grid">
                <article className="panel map-card"><SectionTitle title="Geofence Map" action={<button className="subtle-button" type="button"><SlidersHorizontal size={15} /> Layers</button>} /><MapPanel geofences={geofences} vehicles={vehicles} vehicleLocations={vehicleLocations} /></article>
                <article className="panel alerts-card"><SectionTitle title="Real-time Alerts" action={<Link className="text-link" to="/alerts">View all</Link>} /><AlertFeed alerts={alertsFeed} /></article>
            </section>
            <article className="panel dashboard-table"><SectionTitle title="Geofences" action={<Link className="text-link" to="/geofences">Manage geofences <ArrowDownRight size={15} /></Link>} />{geofenceTable(geofences.slice(0, 5))}</article>
        </>}
        {view === "vehicles" && <><article className="panel"><SectionTitle title="Registered vehicles" action={<span className="count-label">{vehicles.length} total</span>} /><div className="table-wrap"><table><thead><tr><th>Vehicle</th><th>Driver</th><th>Type</th><th>Phone</th><th>Status</th></tr></thead><tbody>{vehicles.map((item) => <tr key={item.id}><td><span className="table-name"><span className="vehicle-mini"><Truck size={16} /></span>{item.vehicle_number}</span></td><td>{item.driver_name}</td><td className="capitalize">{item.vehicle_type}</td><td>{item.phone}</td><td><span className="status-label"><i />{item.status || "Active"}</span></td></tr>)}</tbody></table>{!vehicles.length && <EmptyState>No vehicles registered.</EmptyState>}</div></article><section className="form-grid two-columns"><VehicleForm onCreate={createVehicle} submitting={creatingVehicle} /><LocationUpdateForm vehicles={vehicles} onSubmit={updateLocation} submitting={updatingLocation} /></section></>}
        {view === "geofences" && <>
            <section className="geofence-workspace">
                <article className="panel geofence-map-card">
                    <SectionTitle title="Geofence map" action={<span className="count-label">{selectedGeofenceId ? "1 selected" : "None selected"}</span>} />
                    <MapPanel geofences={selectedGeofences} vehicles={vehicles} vehicleLocations={vehicleLocations} fitToGeofences />
                </article>
                <article className="panel geofence-select-panel">
                    <SectionTitle title="Geofences" action={selectedGeofenceId ? <button className="subtle-button" type="button" onClick={() => setSelectedGeofenceId(null)}>Clear selection</button> : null} />
                    {geofences.length ? <div className="geofence-select-list">
                        {geofences.map((geofence) => <div className="geofence-select-item" key={geofence.id}>
                            <label className="geofence-select-row">
                                <input type="radio" name="geofence-map-selection" checked={selectedGeofenceId === geofence.id} onChange={() => setSelectedGeofenceId(geofence.id)} aria-label={`Show ${geofence.name} on map`} />
                                <span className={`pin-dot category-dot-${geofence.category}`}><MapPin size={14} /></span>
                                <span className="geofence-select-copy"><strong>{geofence.name}</strong><small>{categoryLabels[geofence.category] || geofence.category} · {geofence.coordinates?.length ?? 0} points</small></span>
                            </label>
                            <button className="row-action delete-action" type="button" onClick={() => void deleteGeofence(geofence)} disabled={deletingGeofenceId === geofence.id} aria-label={`Delete ${geofence.name}`} title={`Delete ${geofence.name}`}><Trash2 size={16} /></button>
                        </div>)}
                    </div> : <EmptyState>No geofences to select.</EmptyState>}
                </article>
            </section>
            <section className="geofence-create-section"><GeofenceForm onCreate={createGeofence} submitting={creatingGeofence} /></section>
        </>}
        {view === "alerts" && <><section className="management-grid alert-management"><article className="panel"><SectionTitle title="Configured alerts" action={<span className="count-label">{alerts.length} rules</span>} />{alertTable(alerts)}</article><AlertForm geofences={geofences} vehicles={vehicles} onCreate={createAlert} submitting={configuringAlert} /></section><article className="panel"><SectionTitle title="Recent activity" /><AlertFeed alerts={alertsFeed} /></article></>}
        {view === "violations" && <article className="panel"><SectionTitle title="Violation history" action={<span className="count-label">{violations.length} records</span>} />{violationTable(violations)}</article>}
        {view === "reports" && <><section className="stats-grid report-stats"><StatCard label="Total trips" value={vehicles.length * 12} note="Across all active vehicles" Icon={ArrowUpRight} tone="blue" /><StatCard label="Geofence events" value={violations.length} note="Entry and exit events" Icon={MapPinned} tone="red" /><StatCard label="Active vehicles" value={vehicles.length} note="Currently registered" Icon={Truck} tone="orange" /></section><article className="panel report-panel"><SectionTitle title="Fleet activity" action={<select aria-label="Report period" defaultValue="week"><option value="week">This week</option><option value="month">This month</option></select>} /><div className="chart-area" role="img" aria-label="Fleet activity chart">{[38, 58, 44, 75, 55, 88, 66].map((height, index) => <div className="chart-column" key={index}><span style={{ height: `${height}%` }} /><small>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}</small></div>)}</div></article></>}
        {view === "settings" && <SettingsPage saved={settingsSaved} onSave={() => setSettingsSaved(true)} />}
    </div>;
}

function SettingsPage({ saved, onSave }: { saved: boolean; onSave: () => void }) {
    const [emailAlerts, setEmailAlerts] = useState(true);
    const [liveNotifications, setLiveNotifications] = useState(true);
    return <div className="settings-layout"><article className="panel settings-panel"><SectionTitle title="Profile details" /><div className="field-grid"><label>Full name<input defaultValue="John Doe" /></label><label>Email address<input type="email" defaultValue="john.doe@fleettrack.com" /></label><label>Role<input value="Fleet Manager" readOnly /></label><label>Time zone<select defaultValue="America/Los_Angeles"><option value="America/Los_Angeles">Pacific Time (UTC-08:00)</option><option value="UTC">UTC</option></select></label></div></article><article className="panel settings-panel"><SectionTitle title="Notifications" /><label className="toggle-row"><span><strong>Email alerts</strong><small>Receive geofence and vehicle alerts by email</small></span><input type="checkbox" checked={emailAlerts} onChange={(event) => setEmailAlerts(event.target.checked)} /></label><label className="toggle-row"><span><strong>Live notifications</strong><small>Show real-time events in the alert feed</small></span><input type="checkbox" checked={liveNotifications} onChange={(event) => setLiveNotifications(event.target.checked)} /></label><button type="button" className="primary-button save-settings" onClick={onSave}>{saved ? "Settings saved" : "Save changes"}</button></article></div>;
}