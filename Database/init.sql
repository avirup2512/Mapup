CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS geofences (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  coordinates JSONB NOT NULL,
  category VARCHAR(50) NOT NULL CHECK (category IN ('delivery_zone', 'restricted_zone', 'toll_zone', 'customer_area')),
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id VARCHAR(50) PRIMARY KEY,
  vehicle_number VARCHAR(100) UNIQUE NOT NULL,
  driver_name VARCHAR(255) NOT NULL,
  vehicle_type VARCHAR(50) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_current_status (
  vehicle_id VARCHAR(50) PRIMARY KEY REFERENCES vehicles(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  last_seen TIMESTAMPTZ NOT NULL,
  current_geofence_ids JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS vehicle_location_history (
  id SERIAL PRIMARY KEY,
  vehicle_id VARCHAR(50) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS geofence_events (
  id VARCHAR(50) PRIMARY KEY,
  vehicle_id VARCHAR(50) NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  geofence_id VARCHAR(50) NOT NULL REFERENCES geofences(id) ON DELETE CASCADE,
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('entry', 'exit')),
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS alert_rules (
  id VARCHAR(50) PRIMARY KEY,
  geofence_id VARCHAR(50) NOT NULL REFERENCES geofences(id) ON DELETE CASCADE,
  vehicle_id VARCHAR(50) REFERENCES vehicles(id) ON DELETE CASCADE,
  event_type VARCHAR(20) NOT NULL CHECK (event_type IN ('entry', 'exit', 'both')),
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_geofences_category ON geofences(category);
CREATE INDEX IF NOT EXISTS idx_vehicle_current_status_vehicle ON vehicle_current_status(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_geofence_events_vehicle_time ON geofence_events(vehicle_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_geofence_events_geofence_time ON geofence_events(geofence_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_alert_rules_geofence_vehicle ON alert_rules(geofence_id, vehicle_id);

INSERT INTO users (name, email)
VALUES ('Admin User', 'admin@example.com')
ON CONFLICT (email) DO NOTHING;
