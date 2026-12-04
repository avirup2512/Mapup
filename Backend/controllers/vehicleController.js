const vehicleModel = require("../models/vehicleModel");
const geofenceModel = require("../models/geofenceModel");
const alertModel = require("../models/alertModel");
const alertBroadcaster = require("../services/alertBroadcaster");
const { isPointInsidePolygon, nowNs } = require("../utils/geo");

function validateVehiclePayload(data) {
  if (!data || typeof data !== "object") {
    return "request body is required";
  }

  if (
    !data.vehicle_number ||
    typeof data.vehicle_number !== "string" ||
    !data.vehicle_number.trim()
  ) {
    return "vehicle_number is required";
  }

  if (
    !data.driver_name ||
    typeof data.driver_name !== "string" ||
    !data.driver_name.trim()
  ) {
    return "driver_name is required";
  }

  if (
    !data.vehicle_type ||
    typeof data.vehicle_type !== "string" ||
    !data.vehicle_type.trim()
  ) {
    return "vehicle_type is required";
  }

  if (!data.phone || typeof data.phone !== "string" || !data.phone.trim()) {
    return "phone is required";
  }

  return null;
}

async function createVehicle(req, res) {
  const error = validateVehiclePayload(req.body);
  if (error) {
    return res.status(400).json({ message: error });
  }

  try {
    const vehicle = await vehicleModel.createVehicle({
      vehicle_number: req.body.vehicle_number.trim(),
      driver_name: req.body.driver_name.trim(),
      vehicle_type: req.body.vehicle_type.trim(),
      phone: req.body.phone.trim(),
    });

    return res.status(201).json({
      id: vehicle.id,
      vehicle_number: vehicle.vehicle_number,
      status: vehicle.status,
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to create vehicle", error: error.message });
  }
}

async function listVehicles(req, res) {
  try {
    const vehicles = await vehicleModel.getAllVehicles();
    return res.json({
      vehicles: vehicles.map((vehicle) => ({
        id: vehicle.id,
        vehicle_number: vehicle.vehicle_number,
        driver_name: vehicle.driver_name,
        vehicle_type: vehicle.vehicle_type,
        phone: vehicle.phone,
        status: vehicle.status,
        created_at: vehicle.created_at,
      })),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Unable to fetch vehicles", error: error.message });
  }
}

async function updateVehicleLocation(req, res) {
  const { vehicle_id, latitude, longitude, timestamp } = req.body || {};

  if (!vehicle_id || typeof vehicle_id !== "string") {
    return res.status(400).json({ message: "vehicle_id is required" });
  }

  if (typeof latitude !== "number" || latitude < -90 || latitude > 90) {
    return res
      .status(400)
      .json({ message: "latitude must be a number between -90 and 90" });
  }

  if (typeof longitude !== "number" || longitude < -180 || longitude > 180) {
    return res
      .status(400)
      .json({ message: "longitude must be a number between -180 and 180" });
  }

  if (!timestamp || Number.isNaN(new Date(timestamp).getTime())) {
    return res
      .status(400)
      .json({ message: "timestamp must be a valid ISO 8601 date string" });
  }

  try {
    const vehicle = await vehicleModel.getVehicleById(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const geofences = await geofenceModel.getAllGeofences();
    const currentGeofences = geofences.filter((item) =>
      isPointInsidePolygon([latitude, longitude], item.coordinates),
    );
    const previousState =
      await vehicleModel.getCurrentLocationState(vehicle_id);
    const previousGeoIds = new Set(
      previousState && Array.isArray(previousState.current_geofence_ids)
        ? previousState.current_geofence_ids
        : [],
    );
    const nextGeoIds = new Set(currentGeofences.map((item) => item.id));

    const detectedEvents = [];

    for (const geofence of currentGeofences) {
      if (!previousGeoIds.has(geofence.id)) {
        detectedEvents.push({ event_type: "entry", geofence });
      }
    }

    for (const previousId of previousGeoIds) {
      if (!nextGeoIds.has(previousId)) {
        const previousGeofence = geofences.find(
          (item) => item.id === previousId,
        );
        if (previousGeofence) {
          detectedEvents.push({
            event_type: "exit",
            geofence: previousGeofence,
          });
        }
      }
    }

    await vehicleModel.upsertCurrentLocation({
      vehicle_id,
      latitude,
      longitude,
      timestamp,
    });

    await vehicleModel.insertLocationHistory({
      vehicle_id,
      latitude,
      longitude,
      timestamp,
    });

    await vehicleModel.updateCurrentGeofenceIds(
      vehicle_id,
      Array.from(nextGeoIds),
    );

    for (const event of detectedEvents) {
      const recorded = await vehicleModel.recordGeofenceEvent({
        vehicle_id,
        geofence_id: event.geofence.id,
        event_type: event.event_type,
        latitude,
        longitude,
        timestamp,
      });

      const matchingRules = await alertModel.findMatchingRules({
        geofence_id: event.geofence.id,
        vehicle_id,
        event_type: event.event_type,
      });

      if (matchingRules.length > 0) {
        const message = {
          event_id: recorded.id,
          event_type: recorded.event_type,
          timestamp: recorded.timestamp,
          vehicle: {
            vehicle_id: vehicle.id,
            vehicle_number: vehicle.vehicle_number,
            driver_name: vehicle.driver_name,
          },
          geofence: {
            geofence_id: event.geofence.id,
            geofence_name: event.geofence.name,
            category: event.geofence.category,
          },
          location: {
            latitude,
            longitude,
          },
        };

        alertBroadcaster.broadcast(message);
      }
    }

    return res.json({
      vehicle_id,
      location_updated: true,
      current_geofences: currentGeofences.map((item) => ({
        geofence_id: item.id,
        geofence_name: item.name,
        status: "inside",
      })),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Unable to update vehicle location",
        error: error.message,
      });
  }
}

async function getVehicleLocation(req, res) {
  const { vehicle_id } = req.params;

  try {
    const vehicle = await vehicleModel.getVehicleById(vehicle_id);
    if (!vehicle) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const state = await vehicleModel.getCurrentLocationState(vehicle_id);
    const geofences = await geofenceModel.getAllGeofences();
    const currentGeofences = geofences.filter(
      (item) =>
        Array.isArray(state?.current_geofence_ids) &&
        state.current_geofence_ids.includes(item.id),
    );

    return res.json({
      vehicle_id,
      vehicle_number: vehicle.vehicle_number,
      current_location: state
        ? {
            latitude: Number(state.latitude),
            longitude: Number(state.longitude),
            timestamp: state.last_seen,
          }
        : null,
      current_geofences: currentGeofences.map((item) => ({
        geofence_id: item.id,
        geofence_name: item.name,
        category: item.category,
      })),
      time_ns: nowNs(),
    });
  } catch (error) {
    return res
      .status(500)
      .json({
        message: "Unable to fetch vehicle location",
        error: error.message,
      });
  }
}

module.exports = {
  createVehicle,
  listVehicles,
  updateVehicleLocation,
  getVehicleLocation,
};
