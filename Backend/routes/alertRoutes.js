const express = require("express");
const {
  configureAlert,
  listAlerts,
} = require("../controllers/alertController");

const router = express.Router();

router.post("/configure", configureAlert);
router.get("/", listAlerts);

module.exports = router;
