const mongoose = require("mongoose");

const checklistItemSchema = new mongoose.Schema(
  {
    item: { type: String, required: true },
    status: { type: String, enum: ["pass", "fail", "not_applicable"], default: "pass" },
    notes: { type: String },
  },
  { _id: false }
);

const inspectionSchema = new mongoose.Schema(
  {
    asset: { type: mongoose.Schema.Types.ObjectId, ref: "Asset", required: true },
    inspector: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    checklist: [checklistItemSchema],
    findings: { type: String },
    // Evidence capture (mobile-friendly): store metadata + reference, not raw binary, per DB requirements.
    evidence: [
      {
        fileName: String,
        storageRef: String, // would point at object storage (S3/GridFS) in production
        checksum: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    result: { type: String, enum: ["pass", "fail", "needs_followup"], default: "pass" },
  },
  { timestamps: true }
);

inspectionSchema.index({ asset: 1, createdAt: -1 });

module.exports = mongoose.model("Inspection", inspectionSchema);
