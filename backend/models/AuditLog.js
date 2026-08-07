const mongoose = require("mongoose");

// Append-only by convention: no route ever updates or deletes an AuditLog document.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    action: {
      type: String,
      required: true,
      enum: [
        "login",
        "data_access",
        "create",
        "update",
        "delete",
        "export",
        "ai_execution",
        "ai_approval",
        "ai_rejection",
        "ai_override",
        "config_change",
      ],
    },
    entityType: { type: String, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId },
    metadata: { type: mongoose.Schema.Types.Mixed },
    ip: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

auditLogSchema.index({ entityType: 1, entityId: 1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model("AuditLog", auditLogSchema);
