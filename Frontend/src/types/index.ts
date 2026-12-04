export type GeofenceCategory = "delivery_zone" | "restricted_zone" | "toll_zone" | "customer_area";

export type AlertEventType = "entry" | "exit" | "both";

export interface Geofence {
    id: string;
    name: string;
    description?: string;
    coordinates: number[][];
    category: GeofenceCategory;
    created_at?: string;
}

export interface Vehicle {
    id: string;
    vehicle_number: string;
    driver_name: string;
    vehicle_type: string;
    phone: string;
    status: string;
    created_at?: string;
}

export interface AlertRule {
    alert_id: string;
    geofence_id: string;
    geofence_name?: string;
    vehicle_id?: string | null;
    vehicle_number?: string | null;
    event_type: AlertEventType;
    status: string;
    created_at?: string;
}

export interface Violation {
    id: string;
    vehicle_id: string;
    vehicle_number: string;
    geofence_id: string;
    geofence_name: string;
    event_type: "entry" | "exit";
    latitude: number;
    longitude: number;
    timestamp: string;
}

export interface CreateGeofencePayload {
    name: string;
    description?: string;
    coordinates: number[][];
    category: GeofenceCategory;
}

export interface CreateVehiclePayload {
    vehicle_number: string;
    driver_name: string;
    vehicle_type: string;
    phone: string;
}

export interface LocationUpdatePayload {
    vehicle_id: string;
    latitude: number;
    longitude: number;
    timestamp: string;
}

export interface AlertConfigPayload {
    geofence_id: string;
    vehicle_id?: string;
    event_type: AlertEventType;
}

export interface CurrentVehicleStatus {
    vehicle_id: string;
    vehicle_number: string;
    current_location: {
        latitude: number;
        longitude: number;
        timestamp: string;
    } | null;
    current_geofences: Array<{
        geofence_id: string;
        geofence_name: string;
        category: string;
    }>;
}

export interface AlertMessage {
    event_id: string;
    event_type: "entry" | "exit";
    timestamp: string;
    vehicle: {
        vehicle_id: string;
        vehicle_number: string;
        driver_name: string;
    };
    geofence: {
        geofence_id: string;
        geofence_name: string;
        category: string;
    };
    location: {
        latitude: number;
        longitude: number;
    };
}
