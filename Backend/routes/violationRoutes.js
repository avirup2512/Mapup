const express = require("express");
const pool = require("../config/database");
const { nowNs } = require("../utils/geo");

const router = express.Router();

router.get("/history", async (req, res) => {
  const { vehicle_id, geofence_id, start_date, end_date, limit } = req.query;

  try {
    const conditions = [];
    const params = [];

    if (vehicle_id) {
      conditions.push(`e.vehicle_id = $${params.length + 1}`);
      params.push(vehicle_id);
    }

    if (geofence_id) {
      conditions.push(`e.geofence_id = $${params.length + 1}`);
      params.push(geofence_id);
    }

    if (start_date) {
      conditions.push(`e.timestamp >= $${params.length + 1}`);
      params.push(start_date);
    }

    if (end_date) {
      conditions.push(`e.timestamp <= $${params.length + 1}`);
      params.push(end_date);
    }

    const whereSql = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";
    const limitValue = Math.min(Number(limit) || 50, 500);

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total_count FROM geofence_events e ${whereSql}`,
      params,
    );

    const rowsResult = await pool.query(
      `
        SELECT e.*, v.vehicle_number, g.name AS geofence_name
        FROM geofence_events e
        INNER JOIN vehicles v ON v.id = e.vehicle_id
        INNER JOIN geofences g ON g.id = e.geofence_id
        ${whereSql}
        ORDER BY e.timestamp DESC
        LIMIT $${params.length + 1}
      `,
      [...params, limitValue],
    );

    return res.json({
      violations: rowsResult.rows.map((item) => ({
        id: item.id,
        vehicle_id: item.vehicle_id,
        vehicle_number: item.vehicle_number,
        geofence_id: item.geofence_id,
        geofence_name: item.geofence_name,
        event_type: item.event_type,
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        timestamp: item.timestamp,
      })),
      total_count: Number(countResult.rows[0].total_count),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Unable to fetch violation history",
        error: error.message,
      });
  }
});

module.exports = router;
