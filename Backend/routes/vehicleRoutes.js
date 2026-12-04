const express = require("express");
const {
  createVehicle,
  listVehicles,
  updateVehicleLocation,
  getVehicleLocation,
} = require("../controllers/vehicleController");

const router = express.Router();

router.post("/", createVehicle);
router.get("/", listVehicles);
router.post("/location", updateVehicleLocation);
router.get("/location/:vehicle_id", getVehicleLocation);

module.exports = router;
