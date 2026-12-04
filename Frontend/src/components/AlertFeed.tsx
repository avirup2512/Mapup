import type { AlertMessage } from "../types";
import { formatTimestamp } from "../utils/geo";

interface AlertFeedProps {
    alerts: AlertMessage[];
}

export default function AlertFeed({ alerts }: AlertFeedProps) {
    if (!alerts.length) {
        return (
            <div className="panel">
                <div className="panel-header">
                    <h3>Real-time Alerts</h3>
                </div>
                <p className="empty-text">No alert events yet.</p>
            </div>
        );
    }

    return (
        <div className="panel">
            <div className="panel-header">
                <h3>Real-time Alerts</h3>
            </div>

            <div className="alert-feed">
                {alerts.map((alert) => (
                    <div key={`${alert.event_id}-${alert.timestamp}`} className={`alert-item ${alert.event_type}`}>
                        <strong>{alert.event_type.toUpperCase()}</strong>
                        <p>
                            Vehicle {alert.vehicle.vehicle_number} ({alert.vehicle.driver_name}) {alert.event_type === "entry" ? "entered" : "exited"} {alert.geofence.geofence_name}
                        </p>
                        <small>
                            {formatTimestamp(alert.timestamp)} · {alert.geofence.category}
                        </small>
                    </div>
                ))}
            </div>
        </div>
    );
}
