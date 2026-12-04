const pool = require("../config/database");

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

async function createAlert({ geofence_id, vehicle_id, event_type }) {
  const id = createId("alert");

  const result = await pool.query(
    `
      INSERT INTO alert_rules (id, geofence_id, vehicle_id, event_type, status, created_at)
      VALUES ($1, $2, $3, $4, 'active', NOW())
      RETURNING *
    `,
    [id, geofence_id, vehicle_id || null, event_type],
  );

  return result.rows[0];
}

async function getAlerts({ geofence_id, vehicle_id }) {
  const whereClauses = [];
  const params = [];

  if (geofence_id) {
    whereClauses.push(`ar.geofence_id = $${params.length + 1}`);
    params.push(geofence_id);
  }

  if (vehicle_id) {
    whereClauses.push(`ar.vehicle_id = $${params.length + 1}`);
    params.push(vehicle_id);
  }

  const whereSql = whereClauses.length
    ? `WHERE ${whereClauses.join(" AND ")}`
    : "";

  const result = await pool.query(
    `
      SELECT ar.*, g.name AS geofence_name, v.vehicle_number
      FROM alert_rules ar
      LEFT JOIN geofences g ON g.id = ar.geofence_id
      LEFT JOIN vehicles v ON v.id = ar.vehicle_id
      ${whereSql}
      ORDER BY ar.created_at DESC
    `,
    params,
  );

  return result.rows;
}

async function findMatchingRules({ geofence_id, vehicle_id, event_type }) {
  const result = await pool.query(
    `
      SELECT ar.*, g.name AS geofence_name, v.vehicle_number
      FROM alert_rules ar
      LEFT JOIN geofences g ON g.id = ar.geofence_id
      LEFT JOIN vehicles v ON v.id = ar.vehicle_id
      WHERE ar.geofence_id = $1
        AND ar.status = 'active'
        AND (ar.event_type = 'both' OR ar.event_type = $2)
        AND (ar.vehicle_id IS NULL OR ar.vehicle_id = $3)
      ORDER BY ar.created_at DESC
    `,
    [geofence_id, event_type, vehicle_id],
  );

  return result.rows;
}

module.exports = {
  createAlert,
  getAlerts,
  findMatchingRules,
};
