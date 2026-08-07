const mongoose = require("mongoose");
const { MAINTENANCE_PLAN_TYPES, WORK_ORDER_PRIORITY } = require("../utils/constants");

const maintenancePlanSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    planType: { type: String, enum: MAINTENANCE_PLAN_TYPES, required: true },
    scheduledDate: { type: Date, required: true },
    priority: { type: String, enum: WORK_ORDER_PRIORITY, default: "medium" },
    requiredSkill: { type: String },
    partsNeeded: [{ part: { type: mongoose.Schema.Types.ObjectId, ref: "Part" }, quantity: Number }],
    expectedDowntimeHours: { type: Number, default: 0 },
    status: { type: String, enum: ["proposed", "approved", "scheduled", "completed", "cancelled"], default: "proposed" },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    sourceAIRun: { type: mongoose.Schema.Types.ObjectId, ref: "AIRun" }, // if this plan was AI-recommended
  },
  { timestamps: true }
);

maintenancePlanSchema.index({ asset: 1, scheduledDate: 1 });
maintenancePlanSchema.index({ status: 1 });

module.exports = mongoose.model("MaintenancePlan", maintenancePlanSchema);
