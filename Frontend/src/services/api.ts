import type {
    AlertConfigPayload,
    AlertRule,
    CreateGeofencePayload,
    CreateVehiclePayload,
    CurrentVehicleStatus,
    Geofence,
    LocationUpdatePayload,
    Vehicle,
    Violation,
} from "../types";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";
export const ALERT_WEBSOCKET_URL = `${API_BASE_URL.replace(/\/+$/, "").replace(/^http/, "ws")}/ws/alerts`;

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
        ...options,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data?.message || "Request failed");
    }

    return data as T;
}

export const geofenceApi = {
    list: (category?: string) => {
        const query = category ? `?category=${encodeURIComponent(category)}` : "";
        return request<{ geofences: Geofence[]; time_ns: string }>(`/geofences${query}`);
    },
    create: (payload: CreateGeofencePayload) => request<{ id: string; name: string; status: string; time_ns: string }>("/geofences", {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    delete: (geofenceId: string) => request<{ id: string; deleted: boolean; time_ns: string }>(`/geofences/${encodeURIComponent(geofenceId)}`, {
        method: "DELETE",
    }),
};

export const vehicleApi = {
    list: () => request<{ vehicles: Vehicle[]; time_ns: string }>("/vehicles"),
    create: (payload: CreateVehiclePayload) => request<{ id: string; vehicle_number: string; status: string; time_ns: string }>("/vehicles", {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    updateLocation: (payload: LocationUpdatePayload) => request<{ vehicle_id: string; location_updated: boolean; current_geofences: Array<{ geofence_id: string; geofence_name: string; status: string }>; time_ns: string }>("/vehicles/location", {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    getLocation: (vehicleId: string) => request<CurrentVehicleStatus>(`/vehicles/location/${vehicleId}`),
};

export const alertApi = {
    configure: (payload: AlertConfigPayload) => request<{ alert_id: string; geofence_id: string; vehicle_id?: string | null; event_type: string; status: string; time_ns: string }>("/alerts/configure", {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    list: (geofenceId?: string, vehicleId?: string) => {
        const params = new URLSearchParams();
        if (geofenceId) params.set("geofence_id", geofenceId);
        if (vehicleId) params.set("vehicle_id", vehicleId);
        const query = params.toString() ? `?${params.toString()}` : "";
        return request<{ alerts: AlertRule[]; time_ns: string }>(`/alerts${query}`);
    },
};

export const violationApi = {
    list: (query: { vehicle_id?: string; geofence_id?: string; start_date?: string; end_date?: string; limit?: number } = {}) => {
        const params = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                params.set(key, String(value));
            }
        });
        const url = params.toString() ? `/violations/history?${params.toString()}` : "/violations/history";
        return request<{ violations: Violation[]; total_count: number; time_ns: string }>(url);
    },
};

export default API_BASE_URL;
