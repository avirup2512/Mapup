const geofenceModel = require("../models/geofenceModel");
const { validateGeofenceCoordinates, nowNs } = require("../utils/geo");

async function createGeofence(req, res) {
  const { name, description, coordinates, category } = req.body || {};

  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "name is required" });
  }

  if (
    !category ||
    ![
      "delivery_zone",
      "restricted_zone",
      "toll_zone",
      "customer_area",
    ].includes(category)
  ) {
    return res.status(400).json({
      message:
        "category must be one of: delivery_zone, restricted_zone, toll_zone, customer_area",
    });
  }

  const validation = validateGeofenceCoordinates(coordinates);
  if (!validation.valid) {
    return res.status(400).json({ message: validation.message });
  }

  try {
    const geofence = await geofenceModel.createGeofence({
      name: name.trim(),
      description: description || "",
      coordinates,
      category,
    });

    return res.status(201).json({
      id: geofence.id,
      name: geofence.name,
      status: geofence.status,
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to create geofence", error: error.message });
  }
}

async function listGeofences(req, res) {
  const { category } = req.query;

  try {
    const geofences = await geofenceModel.getAllGeofences(category || null);
    return res.json({
      geofences: geofences.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        coordinates: item.coordinates,
        category: item.category,
        created_at: item.created_at,
      })),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to fetch geofences", error: error.message });
  }
}

async function removeGeofence(req, res) {
  try {
    const geofence = await geofenceModel.deleteGeofence(req.params.id);
    if (!geofence) {
      return res.status(404).json({ message: "Geofence not found" });
    }

    return res.json({ id: geofence.id, deleted: true, time_ns: nowNs() });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to delete geofence", error: error.message });
  }
}

module.exports = {
  createGeofence,
  listGeofences,
  removeGeofence,
};
