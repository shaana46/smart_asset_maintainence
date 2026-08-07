const mongoose = require("mongoose");
const { AI_RUN_TYPES, AI_RUN_STATUS } = require("../utils/constants");

// Every AI recommendation in the system is stored here so it can be shown with
// source data, confidence, explanation, timestamp, model/version, and traced
// to an approve/reject/override decision by an authorised user.
const aiRunSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    runType: { type: String, enum: AI_RUN_TYPES, required: true },
    modelVersion: { type: String, required: true, default: "rule-engine-v1" },

    // Snapshot of the inputs used, so a later audit can reproduce the reasoning.
    inputSnapshot: {
      telemetrySummary: mongoose.Schema.Types.Mixed,
      recentInspections: mongoose.Schema.Types.Mixed,
      usageContext: mongoose.Schema.Types.Mixed,
    },

    output: {
      healthScore: Number, // 0-100
      riskLevel: { type: String, enum: ["low", "medium", "high", "critical"] },
      remainingUsefulLifeDays: Number,
      anomalyDetected: Boolean,
      confidence: { type: Number, min: 0, max: 1, required: true },
      explanation: { type: String, required: true }, // plain-language, cites observable factors only
      recommendedAction: {
        summary: String,
        requiredSkill: String,
        probableParts: [String],
        expectedDowntimeHours: Number,
        priority: { type: String, enum: ["low", "medium", "high", "urgent"] },
      },
    },

    status: { type: String, enum: AI_RUN_STATUS, default: "pending_review" },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewDecision: { type: String, enum: ["approved", "rejected", "overridden"] },
    overrideReason: { type: String },
    reviewedAt: { type: Date },

    // Feedback loop for tracking prediction quality over time.
    outcomeFeedback: {
      wasFalseAlarm: Boolean,
      wasMissedFailure: Boolean,
      leadTimeDaysActual: Number,
      notedAt: Date,
    },
  },
  { timestamps: true }
);

aiRunSchema.index({ asset: 1, createdAt: -1 });
aiRunSchema.index({ status: 1 });
aiRunSchema.index({ runType: 1 });

module.exports = mongoose.model("AIRun", aiRunSchema);
