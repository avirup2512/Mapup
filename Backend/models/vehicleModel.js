const pool = require("../config/database");

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

async function createVehicle({
  vehicle_number,
  driver_name,
  vehicle_type,
  phone,
}) {
  const id = createId("veh");

  const result = await pool.query(
    `
      INSERT INTO vehicles (id, vehicle_number, driver_name, vehicle_type, phone, status, created_at)
      VALUES ($1, $2, $3, $4, $5, 'active', NOW())
      RETURNING *
    `,
    [id, vehicle_number, driver_name, vehicle_type, phone],
  );

  return result.rows[0];
}

async function getAllVehicles() {
  const result = await pool.query(
    `SELECT * FROM vehicles ORDER BY created_at DESC`,
  );

  return result.rows;
}

async function getVehicleById(id) {
  const result = await pool.query("SELECT * FROM vehicles WHERE id = $1", [id]);
  return result.rows[0];
}

async function upsertCurrentLocation({
  vehicle_id,
  latitude,
  longitude,
  timestamp,
}) {
  const result = await pool.query(
    `
      INSERT INTO vehicle_current_status (vehicle_id, latitude, longitude, last_seen, current_geofence_ids)
      VALUES ($1, $2, $3, $4, '[]'::jsonb)
      ON CONFLICT (vehicle_id)
      DO UPDATE SET latitude = EXCLUDED.latitude,
                    longitude = EXCLUDED.longitude,
                    last_seen = EXCLUDED.last_seen,
                    current_geofence_ids = EXCLUDED.current_geofence_ids
      RETURNING *
    `,
    [vehicle_id, latitude, longitude, timestamp],
  );

  return result.rows[0];
}

async function getCurrentLocationState(vehicle_id) {
  const result = await pool.query(
    `SELECT * FROM vehicle_current_status WHERE vehicle_id = $1`,
    [vehicle_id],
  );

  return result.rows[0] || null;
}

async function insertLocationHistory({
  vehicle_id,
  latitude,
  longitude,
  timestamp,
}) {
  const result = await pool.query(
    `
      INSERT INTO vehicle_location_history (vehicle_id, latitude, longitude, timestamp)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `,
    [vehicle_id, latitude, longitude, timestamp],
  );

  return result.rows[0];
}

async function updateCurrentGeofenceIds(vehicle_id, geofenceIds) {
  const result = await pool.query(
    `
      UPDATE vehicle_current_status
      SET current_geofence_ids = $2::jsonb,
          last_seen = NOW()
      WHERE vehicle_id = $1
      RETURNING *
    `,
    [vehicle_id, JSON.stringify(geofenceIds)],
  );

  return result.rows[0];
}

async function recordGeofenceEvent({
  vehicle_id,
  geofence_id,
  event_type,
  latitude,
  longitude,
  timestamp,
}) {
  const id = `${event_type}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;

  const result = await pool.query(
    `
      INSERT INTO geofence_events (id, vehicle_id, geofence_id, event_type, latitude, longitude, timestamp)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `,
    [id, vehicle_id, geofence_id, event_type, latitude, longitude, timestamp],
  );

  return result.rows[0];
}

async function getVehicleLocationHistory({
  vehicle_id,
  geofence_id,
  startDate,
  endDate,
  limit,
}) {
  const whereClauses = [];
  const params = [];

  if (vehicle_id) {
    whereClauses.push(`vehicle_id = $${params.length + 1}`);
    params.push(vehicle_id);
  }

  if (geofence_id) {
    whereClauses.push(`geofence_id = $${params.length + 1}`);
    params.push(geofence_id);
  }

  if (startDate) {
    whereClauses.push(`timestamp >= $${params.length + 1}`);
    params.push(startDate);
  }

  if (endDate) {
    whereClauses.push(`timestamp <= $${params.length + 1}`);
    params.push(endDate);
  }

  const whereSql = whereClauses.length
    ? `WHERE ${whereClauses.join(" AND ")}`
    : "";
  const limitValue = Math.min(Number(limit) || 50, 500);

  const result = await pool.query(
    `
      SELECT *
      FROM geofence_events
      ${whereSql}
      ORDER BY timestamp DESC
      LIMIT $${params.length + 1}
    `,
    [...params, limitValue],
  );

  return result.rows;
}

module.exports = {
  createVehicle,
  getAllVehicles,
  getVehicleById,
  upsertCurrentLocation,
  getCurrentLocationState,
  insertLocationHistory,
  updateCurrentGeofenceIds,
  recordGeofenceEvent,
  getVehicleLocationHistory,
};
