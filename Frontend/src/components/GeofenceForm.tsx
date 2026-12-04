import { useMemo, useState } from "react";
import type { GeofenceCategory } from "../types";

interface GeofenceFormProps {
    onCreate: (payload: { name: string; description: string; category: GeofenceCategory; coordinates: number[][] }) => Promise<void> | void;
    submitting: boolean;
}

const categoryOptions: GeofenceCategory[] = ["delivery_zone", "restricted_zone", "toll_zone", "customer_area"];

export default function GeofenceForm({ onCreate, submitting }: GeofenceFormProps) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState<GeofenceCategory>("delivery_zone");
    const [coordinatesText, setCoordinatesText] = useState(
        "37.7749,-122.4194\n37.7849,-122.4194\n37.7849,-122.4094\n37.7749,-122.4094\n37.7749,-122.4194"
    );

    const coordinatesPreview = useMemo(() => {
        return coordinatesText
            .split(/\n|,/)
            .filter(Boolean)
            .map((value) => Number(value.trim()))
            .filter((value) => !Number.isNaN(value));
    }, [coordinatesText]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const rows = coordinatesText
            .split(/\n/)
            .map((row) => row.trim())
            .filter(Boolean)
            .map((row) => row.split(",").map((part) => Number(part.trim())))
            .filter(([lat, lng]) => !Number.isNaN(lat) && !Number.isNaN(lng));

        if (rows.length < 4) {
            alert("Please provide at least 4 coordinate pairs, including the closing point.");
            return;
        }

        const first = rows[0];
        const last = rows[rows.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
            alert("The first and last coordinate must be identical to close the polygon.");
            return;
        }

        await onCreate({
            name: name.trim(),
            description,
            category,
            coordinates: rows,
        });

        setName("");
        setDescription("");
        setCoordinatesText("37.7749,-122.4194\n37.7849,-122.4194\n37.7849,-122.4094\n37.7749,-122.4094\n37.7749,-122.4194");
    };

    return (
        <form className="panel form-panel" onSubmit={handleSubmit}>
            <div className="panel-header">
                <h3>Create Geofence</h3>
            </div>

            <div className="field-grid">
                <label>
                    Name
                    <input value={name} onChange={(event) => setName(event.target.value)} required />
                </label>

                <label>
                    Category
                    <select value={category} onChange={(event) => setCategory(event.target.value as GeofenceCategory)}>
                        {categoryOptions.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <label>
                Description
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
            </label>

            <label>
                Coordinates (one pair per line: latitude,longitude)
                <textarea value={coordinatesText} onChange={(event) => setCoordinatesText(event.target.value)} rows={6} />
            </label>

            <div className="helper-text">
                Sample points detected: {coordinatesPreview.length ? coordinatesPreview.slice(0, 8).join(", ") : "none"}
            </div>

            <button type="submit" className="primary-button" disabled={submitting}>
                {submitting ? "Creating..." : "Create Geofence"}
            </button>
        </form>
    );
}
