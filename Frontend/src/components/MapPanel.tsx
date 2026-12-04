import { useEffect } from "react";
import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, Polygon, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { Geofence, Vehicle } from "../types";

interface MapPanelProps {
    geofences: Geofence[];
    vehicles: Vehicle[];
    vehicleLocations: Record<string, { latitude: number; longitude: number } | null>;
    fitToGeofences?: boolean;
}

function FitGeofences({ geofences }: { geofences: Geofence[] }) {
    const map = useMap();

    useEffect(() => {
        const coordinates = geofences.flatMap((geofence) => geofence.coordinates.map(([latitude, longitude]) => [latitude, longitude] as [number, number]));
        if (!coordinates.length) {
            map.setView([37.7749, -122.4194], 12);
        } else if (coordinates.length === 1) {
            map.setView(coordinates[0], 14);
        } else {
            map.fitBounds(coordinates, { padding: [28, 28], maxZoom: 14 });
        }
    }, [geofences, map]);

    return null;
}

export default function MapPanel({ geofences, vehicles, vehicleLocations, fitToGeofences = false }: MapPanelProps) {
    return (
        <div className="panel map-panel">
            <div className="panel-header">
                <h3>Geofence Map</h3>
            </div>

            <div className="map-container">
                <MapContainer center={[37.7749, -122.4194]} zoom={12} scrollWheelZoom={false} className="map-leaflet">
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    {fitToGeofences && <FitGeofences geofences={geofences} />}
                    {geofences.map((geofence) => {
                        const colors: Record<string, string> = {
                            delivery_zone: "#2164f5",
                            restricted_zone: "#ef4444",
                            toll_zone: "#f59e0b",
                            customer_area: "#22a05a",
                        };
                        const positions = geofence.coordinates.map(([latitude, longitude]) => [latitude, longitude] as [number, number]);
                        return <Polygon key={`area-${geofence.id}`} positions={positions} pathOptions={{ color: colors[geofence.category] || "#2164f5", fillColor: colors[geofence.category] || "#2164f5", fillOpacity: 0.16, weight: 2, dashArray: "6 5" }}><Tooltip>{geofence.name}</Tooltip></Polygon>;
                    })}
                    {vehicles.map((vehicle) => {
                        const location = vehicleLocations[vehicle.id];
                        if (!location) {
                            return null;
                        }

                        return (
                            <CircleMarker key={vehicle.id} center={[location.latitude, location.longitude]} radius={8} pathOptions={{ color: "#fff", weight: 2, fillColor: vehicle.status === "violation" ? "#ef3038" : vehicle.status === "idle" ? "#2164f5" : "#239447", fillOpacity: 1 }}>
                                <Tooltip>{vehicle.vehicle_number}</Tooltip>
                            </CircleMarker>
                        );
                    })}
                </MapContainer>
            </div>
        </div>
    );
}
