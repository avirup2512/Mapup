const alertModel = require("../models/alertModel");
const geofenceModel = require("../models/geofenceModel");
const vehicleModel = require("../models/vehicleModel");
const { nowNs } = require("../utils/geo");

async function configureAlert(req, res) {
  const { geofence_id, vehicle_id, event_type } = req.body || {};

  if (!geofence_id || typeof geofence_id !== "string") {
    return res.status(400).json({ message: "geofence_id is required" });
  }

  if (!event_type || !["entry", "exit", "both"].includes(event_type)) {
    return res.status(400).json({
      message: "event_type must be one of: entry, exit, both",
    });
  }

  try {
    const geofence = await geofenceModel.getGeofenceById(geofence_id);
    if (!geofence) {
      return res.status(404).json({ message: "Geofence not found" });
    }

    if (vehicle_id) {
      const vehicle = await vehicleModel.getVehicleById(vehicle_id);
      if (!vehicle) {
        return res.status(404).json({ message: "Vehicle not found" });
      }
    }

    const alert = await alertModel.createAlert({
      geofence_id,
      vehicle_id: vehicle_id || null,
      event_type,
    });

    return res.status(201).json({
      alert_id: alert.id,
      geofence_id: alert.geofence_id,
      vehicle_id: alert.vehicle_id,
      event_type: alert.event_type,
      status: alert.status,
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to configure alert", error: error.message });
  }
}

async function listAlerts(req, res) {
  const { geofence_id, vehicle_id } = req.query;

  try {
    const alerts = await alertModel.getAlerts({ geofence_id, vehicle_id });

    return res.json({
      alerts: alerts.map((item) => ({
        alert_id: item.id,
        geofence_id: item.geofence_id,
        geofence_name: item.geofence_name,
        vehicle_id: item.vehicle_id,
        vehicle_number: item.vehicle_number,
        event_type: item.event_type,
        status: item.status,
        created_at: item.created_at,
      })),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to fetch alerts", error: error.message });
  }
}

module.exports = {
  configureAlert,
  listAlerts,
};
