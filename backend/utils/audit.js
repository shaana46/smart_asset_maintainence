const AuditLog = require("../models/AuditLog");

async function recordAudit({ actor, action, entityType, entityId, metadata, ip }) {
  try {
    await AuditLog.create({ actor, action, entityType, entityId, metadata, ip });
  } catch (err) {
    // Audit logging must never crash the primary request; log and move on.
    console.error("[audit] failed to record audit event:", err.message);
  }
}

module.exports = { recordAudit };
