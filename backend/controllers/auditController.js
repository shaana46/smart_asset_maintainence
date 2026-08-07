const AuditLog = require("../models/AuditLog");

async function listAuditLogs(req, res) {
  const { entityType, action, actor, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (entityType) filter.entityType = entityType;
  if (action) filter.action = action;
  if (actor) filter.actor = actor;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("actor", "name email"),
    AuditLog.countDocuments(filter),
  ]);

  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

module.exports = { listAuditLogs };
