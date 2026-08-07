const mongoose = require("mongoose");

// A simulated telemetry stream (stands in for IoT gateways / SCADA feeds).
const telemetrySchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    metric: { type: String, required: true }, // e.g. "error_rate", "latency_ms", "cpu_pct", "uptime_pct"
    value: { type: Number, required: true },
    unit: { type: String },
    recordedAt: { type: Date, default: Date.now },
    source: { type: String, default: "simulated" }, // simulated | iot_gateway | scada | manual
  },
  { timestamps: true }
);

telemetrySchema.index({ asset: 1, metric: 1, recordedAt: -1 });

module.exports = mongoose.model("Telemetry", telemetrySchema);
