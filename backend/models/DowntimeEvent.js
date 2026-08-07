const mongoose = require("mongoose");

const downtimeEventSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    cause: { type: String },
    relatedWorkOrder: { type: mongoose.Schema.Types.ObjectId, ref: "WorkOrder" },
  },
  { timestamps: true }
);

downtimeEventSchema.index({ asset: 1, startTime: -1 });

module.exports = mongoose.model("DowntimeEvent", downtimeEventSchema);
