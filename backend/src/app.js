require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const db = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const memoryRoutes = require("./routes/memoryRoutes");
const syncRoutes = require("./routes/syncRoutes");
const photoRoutes = require("./routes/photoRoutes");

const app = express();

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || "0.0.0.0";

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "20mb" }));

// Public and protected authentication routes.
app.use("/api/auth", authRoutes);

// Protected memory routes.
app.use("/api/memories", memoryRoutes);

// Protected synchronization routes.
app.use("/api/sync", syncRoutes);

// Protected photo sync routes.
app.use("/api/photos", photoRoutes);

// Health-check endpoint.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Memory Map API is running.",
    database: db.open ? "connected" : "disconnected",
  });
});

// Handle unknown routes.
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found.",
  });
});

// Central error handler.
app.use((error, req, res, next) => {
  console.error("Server error:", error);

  res.status(500).json({
    success: false,
    message: "Internal server error.",
  });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`Memory Map API running at http://localhost:${PORT}`);
  });
}

module.exports = app;
