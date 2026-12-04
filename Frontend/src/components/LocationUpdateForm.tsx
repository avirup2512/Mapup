import { useState } from "react";
import type { Vehicle } from "../types";
import { createDefaultTimestamp } from "../utils/geo";

interface LocationUpdateFormProps {
    vehicles: Vehicle[];
    onSubmit: (payload: { vehicle_id: string; latitude: number; longitude: number; timestamp: string }) => Promise<void> | void;
    submitting: boolean;
}

export default function LocationUpdateForm({ vehicles, onSubmit, submitting }: LocationUpdateFormProps) {
    const [vehicleId, setVehicleId] = useState("");
    const [latitude, setLatitude] = useState("37.7849");
    const [longitude, setLongitude] = useState("-122.4194");
    const [timestamp, setTimestamp] = useState(createDefaultTimestamp());

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!vehicleId) {
            alert("Please choose a vehicle");
            return;
        }

        await onSubmit({
            vehicle_id: vehicleId,
            latitude: Number(latitude),
            longitude: Number(longitude),
            timestamp,
        });
    };

    return (
        <form className="panel form-panel" onSubmit={handleSubmit}>
            <div className="panel-header">
                <h3>Update Vehicle Location</h3>
            </div>

            <label>
                Vehicle
                <select value={vehicleId} onChange={(event) => setVehicleId(event.target.value)} required>
                    <option value="">Select vehicle</option>
                    {vehicles.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                            {vehicle.vehicle_number}
                        </option>
                    ))}
                </select>
            </label>

            <div className="field-grid">
                <label>
                    Latitude
                    <input value={latitude} onChange={(event) => setLatitude(event.target.value)} required />
                </label>

                <label>
                    Longitude
                    <input value={longitude} onChange={(event) => setLongitude(event.target.value)} required />
                </label>
            </div>

            <label>
                Timestamp
                <input type="datetime-local" value={timestamp.slice(0, 16)} onChange={(event) => setTimestamp(new Date(event.target.value).toISOString())} required />
            </label>

            <button type="submit" className="primary-button" disabled={submitting}>
                {submitting ? "Updating..." : "Update Location"}
            </button>
        </form>
    );
}
