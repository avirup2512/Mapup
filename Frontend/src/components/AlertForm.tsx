import { useState } from "react";
import type { AlertEventType, Geofence, Vehicle } from "../types";

interface AlertFormProps {
    geofences: Geofence[];
    vehicles: Vehicle[];
    onCreate: (payload: { geofence_id: string; vehicle_id?: string; event_type: AlertEventType }) => Promise<void> | void;
    submitting: boolean;
}

export default function AlertForm({ geofences, vehicles, onCreate, submitting }: AlertFormProps) {
    const [geofenceId, setGeofenceId] = useState("");
    const [vehicleId, setVehicleId] = useState("");
    const [eventType, setEventType] = useState<AlertEventType>("entry");

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!geofenceId) {
            alert("Please select a geofence");
            return;
        }

        await onCreate({
            geofence_id: geofenceId,
            vehicle_id: vehicleId || undefined,
            event_type: eventType,
        });

        setGeofenceId("");
        setVehicleId("");
        setEventType("entry");
    };

    return (
        <form className="panel form-panel" onSubmit={handleSubmit}>
            <div className="panel-header">
                <h3>Alert Configuration</h3>
            </div>

            <label>
                Geofence
                <select value={geofenceId} onChange={(event) => setGeofenceId(event.target.value)} required>
                    <option value="">Select a geofence</option>
                    {geofences.map((geofence) => (
                        <option key={geofence.id} value={geofence.id}>
                            {geofence.name}
                        </option>
                    ))}
                </select>
            </label>

            <label>
                Vehicle (optional)
                <select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)}>
                    <option value="">All vehicles</option>
                    {vehicles.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                            {vehicle.vehicle_number} - {vehicle.driver_name}
                        </option>
                    ))}
                </select>
            </label>

            <label>
                Event Type
                <select value={eventType} onChange={(event) => setEventType(event.target.value as AlertEventType)}>
                    <option value="entry">Entry</option>
                    <option value="exit">Exit</option>
                    <option value="both">Both</option>
                </select>
            </label>

            <button type="submit" className="primary-button" disabled={submitting}>
                {submitting ? "Saving..." : "Save Alert Rule"}
            </button>
        </form>
    );
}
