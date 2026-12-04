import { useState } from "react";

interface VehicleFormProps {
    onCreate: (payload: { vehicle_number: string; driver_name: string; vehicle_type: string; phone: string }) => Promise<void> | void;
    submitting: boolean;
}

export default function VehicleForm({ onCreate, submitting }: VehicleFormProps) {
    const [vehicleNumber, setVehicleNumber] = useState("");
    const [driverName, setDriverName] = useState("");
    const [vehicleType, setVehicleType] = useState("truck");
    const [phone, setPhone] = useState("");

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await onCreate({
            vehicle_number: vehicleNumber.trim(),
            driver_name: driverName.trim(),
            vehicle_type: vehicleType.trim(),
            phone: phone.trim(),
        });

        setVehicleNumber("");
        setDriverName("");
        setVehicleType("truck");
        setPhone("");
    };

    return (
        <form className="panel form-panel" onSubmit={handleSubmit}>
            <div className="panel-header">
                <h3>Register Vehicle</h3>
            </div>

            <div className="field-grid">
                <label>
                    Vehicle Number
                    <input value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value)} required />
                </label>

                <label>
                    Driver Name
                    <input value={driverName} onChange={(event) => setDriverName(event.target.value)} required />
                </label>
            </div>

            <div className="field-grid">
                <label>
                    Vehicle Type
                    <select value={vehicleType} onChange={(event) => setVehicleType(event.target.value)}>
                        <option value="truck">Truck</option>
                        <option value="car">Car</option>
                        <option value="van">Van</option>
                        <option value="motorcycle">Motorcycle</option>
                    </select>
                </label>

                <label>
                    Phone
                    <input value={phone} onChange={(event) => setPhone(event.target.value)} required />
                </label>
            </div>

            <button type="submit" className="primary-button" disabled={submitting}>
                {submitting ? "Registering..." : "Register Vehicle"}
            </button>
        </form>
    );
}
