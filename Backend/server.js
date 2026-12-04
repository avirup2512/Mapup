const express = require("express");
const http = require("http");
const cors = require("cors");
const { WebSocketServer } = require("ws");

const pool = require("./config/database");
const alertBroadcaster = require("./services/alertBroadcaster");

const geofenceRoutes = require("./routes/geofenceRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const alertRoutes = require("./routes/alertRoutes");
const violationRoutes = require("./routes/violationRoutes");

const app = express();
const server = http.createServer(app);
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");
    res.json({
      status: "ok",
      message: "Backend is running",
      database: {
        connected: true,
        current_time: result.rows[0].current_time,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Database connection failed",
      error: error.message,
    });
  }
});

app.use("/geofences", geofenceRoutes);
app.use("/vehicles", vehicleRoutes);
app.use("/alerts", alertRoutes);
app.use("/violations", violationRoutes);

const wss = new WebSocketServer({
  server,
  path: "/ws/alerts",
});

alertBroadcaster.setServer(wss);

wss.on("connection", (ws) => {
  ws.send(
    JSON.stringify({
      type: "connected",
      message: "Connected to geofence alert stream",
    }),
  );

  ws.on("close", () => {
    console.log("WebSocket client disconnected");
  });
});

server.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`);
  console.log(`WebSocket alerts available at ws://localhost:${port}/ws/alerts`);
});
