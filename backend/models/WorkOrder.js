const mongoose = require("mongoose");
const { WORK_ORDER_STATUS, WORK_ORDER_PRIORITY } = require("../utils/constants");

const workOrderSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    title: { type: String, required: true },
    description: { type: String },
    priority: { type: String, enum: WORK_ORDER_PRIORITY, default: "medium" },
    status: { type: String, enum: WORK_ORDER_STATUS, default: "open" },

    requiredSkill: { type: String },
    assignedTechnician: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    acknowledgedAt: { type: Date },

    partsUsed: [{ part: { type: mongoose.Schema.Types.ObjectId, ref: "Part" }, quantity: Number }],
    expectedDowntimeHours: { type: Number, default: 0 },
    actualDowntimeHours: { type: Number },

    approval: {
      required: { type: Boolean, default: true },
      approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      approvedAt: { type: Date },
    },

    closureVerification: {
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      verifiedAt: { type: Date },
      notes: { type: String },
    },

    evidence: [
      {
        fileName: String,
        storageRef: String,
        checksum: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    relatedInspection: { type: mongoose.Schema.Types.ObjectId, ref: "Inspection" },
    relatedAIRun: { type: mongoose.Schema.Types.ObjectId, ref: "AIRun" },

    // idempotency support for critical create/close writes coming from clients/integrations
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

workOrderSchema.index({ asset: 1, status: 1 });
workOrderSchema.index({ assignedTechnician: 1, status: 1 });
workOrderSchema.index({ priority: 1, status: 1 });

module.exports = mongoose.model("WorkOrder", workOrderSchema);
