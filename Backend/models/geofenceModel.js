const pool = require("../config/database");

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

async function createGeofence({ name, description, coordinates, category }) {
  const id = createId("geo");

  const result = await pool.query(
    `
      INSERT INTO geofences (id, name, description, coordinates, category, status, created_at)
      VALUES ($1, $2, $3, $4::jsonb, $5, 'active', NOW())
      RETURNING *
    `,
    [id, name, description || "", JSON.stringify(coordinates), category],
  );

  return result.rows[0];
}

async function getAllGeofences(category) {
  let query = `
    SELECT *
    FROM geofences
  `;
  const params = [];

  if (category) {
    query += " WHERE category = $1";
    params.push(category);
  }

  query += " ORDER BY created_at DESC";

  const result = await pool.query(query, params);
  return result.rows;
}

async function getGeofenceById(id) {
  const result = await pool.query("SELECT * FROM geofences WHERE id = $1", [
    id,
  ]);
  return result.rows[0];
}

async function deleteGeofence(id) {
  const result = await pool.query("DELETE FROM geofences WHERE id = $1 RETURNING id", [id]);
  return result.rows[0];
}

module.exports = {
  createGeofence,
  getAllGeofences,
  getGeofenceById,
  deleteGeofence,
};
