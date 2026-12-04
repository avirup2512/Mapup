const express = require("express");
const {
  createGeofence,
  listGeofences,
  removeGeofence,
} = require("../controllers/geofenceController");

const router = express.Router();

router.post("/", createGeofence);
router.get("/", listGeofences);
router.delete("/:id", removeGeofence);

module.exports = router;
