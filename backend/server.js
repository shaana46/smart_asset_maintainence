require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const assetRoutes = require("./routes/assetRoutes");
const aiRoutes = require("./routes/aiRoutes");
const inspectionRoutes = require("./routes/inspectionRoutes");
const workOrderRoutes = require("./routes/workOrderRoutes");
const maintenancePlanRoutes = require("./routes/maintenancePlanRoutes");
const partRoutes = require("./routes/partRoutes");
const courseRoutes = require("./routes/courseRoutes");
const enrolmentRoutes = require("./routes/enrolmentRoutes");
const assessmentRoutes = require("./routes/assessmentRoutes");
const mentoringRoutes = require("./routes/mentoringRoutes");
const supportRoutes = require("./routes/supportRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const auditRoutes = require("./routes/auditRoutes");

const app = express();

// Required on Render (and other reverse proxies) so rate-limit / req.ip use the real client IP.
app.set("trust proxy", 1);

app.use(helmet());

// Allow CORS from any origin (reflects request Origin so credentials still work).
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(morgan("tiny"));

// Health check for uptime monitoring / platform health probes.
app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.use("/api/auth", authRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/ai-runs", aiRoutes);
app.use("/api/inspections", inspectionRoutes);
app.use("/api/work-orders", workOrderRoutes);
app.use("/api/maintenance-plans", maintenancePlanRoutes);
app.use("/api/parts", partRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrolments", enrolmentRoutes);
app.use("/api/assessments", assessmentRoutes);
app.use("/api/mentoring", mentoringRoutes);
app.use("/api/support-tickets", supportRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit-logs", auditRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: "Route not found" } });
});

// Structured error handler - never leaks stack traces to the client.
app.use((err, req, res, next) => {
  console.error("[error]", err);
  const status = err.status || 500;
  res.status(status).json({
    error: {
      code: err.code || "INTERNAL_ERROR",
      message: status === 500 ? "An unexpected error occurred" : err.message,
    },
  });
});

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`[server] listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("[server] failed to connect to database:", err.message);
    process.exit(1);
  });

module.exports = app;
