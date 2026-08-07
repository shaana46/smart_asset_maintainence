const WorkOrder = require("../models/WorkOrder");
const Asset = require("../models/Asset");
const DowntimeEvent = require("../models/DowntimeEvent");
const Notification = require("../models/Notification");
const { recordAudit } = require("../utils/audit");

async function listWorkOrders(req, res) {
  const { asset, status, priority, assignedTechnician, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (asset) filter.asset = asset;
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignedTechnician) filter.assignedTechnician = assignedTechnician;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    WorkOrder.find(filter)
      .sort({ priority: 1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("asset", "name assetType criticality")
      .populate("assignedTechnician", "name"),
    WorkOrder.countDocuments(filter),
  ]);

  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

async function getWorkOrder(req, res) {
  const wo = await WorkOrder.findById(req.params.id)
    .populate("asset")
    .populate("assignedTechnician", "name email")
    .populate("approval.approvedBy", "name")
    .populate("closureVerification.verifiedBy", "name");
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });
  res.json({ workOrder: wo });
}

// Idempotent create: if an idempotencyKey is reused, return the original record
// instead of creating a duplicate work order (critical write per the spec).
async function createWorkOrder(req, res) {
  const { idempotencyKey } = req.body;
  if (idempotencyKey) {
    const existing = await WorkOrder.findOne({ idempotencyKey });
    if (existing) return res.status(200).json({ workOrder: existing, idempotent: true });
  }

  const wo = await WorkOrder.create(req.body);
  await recordAudit({ actor: req.user._id, action: "create", entityType: "WorkOrder", entityId: wo._id, metadata: req.body });
  res.status(201).json({ workOrder: wo });
}

async function assignWorkOrder(req, res) {
  const { technicianId, requiredSkill } = req.body;
  const wo = await WorkOrder.findByIdAndUpdate(
    req.params.id,
    { assignedTechnician: technicianId, requiredSkill, status: "assigned" },
    { new: true }
  );
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });

  await recordAudit({ actor: req.user._id, action: "update", entityType: "WorkOrder", entityId: wo._id, metadata: { assigned: technicianId } });
  if (technicianId) {
    await Notification.create({ user: technicianId, type: "work_order_assigned", message: `You were assigned work order: ${wo.title}`, link: `/work-orders/${wo._id}` });
  }
  res.json({ workOrder: wo });
}

async function acknowledgeWorkOrder(req, res) {
  const wo = await WorkOrder.findById(req.params.id);
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });
  if (String(wo.assignedTechnician) !== String(req.user._id)) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Only the assigned technician can acknowledge this work order" } });
  }
  wo.acknowledgedAt = new Date();
  wo.status = "in_progress";
  await wo.save();
  await recordAudit({ actor: req.user._id, action: "update", entityType: "WorkOrder", entityId: wo._id, metadata: { acknowledged: true } });
  res.json({ workOrder: wo });
}

async function addEvidence(req, res) {
  const { fileName, storageRef, checksum } = req.body;
  const wo = await WorkOrder.findByIdAndUpdate(
    req.params.id,
    { $push: { evidence: { fileName, storageRef, checksum } } },
    { new: true }
  );
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });
  res.json({ workOrder: wo });
}

async function updateStatus(req, res) {
  const { status, actualDowntimeHours } = req.body;
  const wo = await WorkOrder.findById(req.params.id);
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });

  wo.status = status;
  if (actualDowntimeHours != null) wo.actualDowntimeHours = actualDowntimeHours;
  await wo.save();
  await recordAudit({ actor: req.user._id, action: "update", entityType: "WorkOrder", entityId: wo._id, metadata: { status } });
  res.json({ workOrder: wo });
}

async function approveWorkOrder(req, res) {
  const wo = await WorkOrder.findByIdAndUpdate(
    req.params.id,
    { "approval.approvedBy": req.user._id, "approval.approvedAt": new Date() },
    { new: true }
  );
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });
  await recordAudit({ actor: req.user._id, action: "update", entityType: "WorkOrder", entityId: wo._id, metadata: { approved: true } });
  res.json({ workOrder: wo });
}

// Closure verification: idempotent on repeated calls with the same key.
async function closeWorkOrder(req, res) {
  const { notes, idempotencyKey } = req.body;
  const wo = await WorkOrder.findById(req.params.id);
  if (!wo) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Work order not found" } });

  if (wo.status === "closed") {
    return res.status(200).json({ workOrder: wo, idempotent: true });
  }

  wo.status = "closed";
  wo.closureVerification = { verifiedBy: req.user._id, verifiedAt: new Date(), notes };
  if (idempotencyKey) wo.idempotencyKey = idempotencyKey;
  await wo.save();

  // Close out any open downtime event tied to this work order.
  await DowntimeEvent.updateMany({ relatedWorkOrder: wo._id, endTime: { $exists: false } }, { endTime: new Date() });

  // Reflect back onto the asset's operational status.
  await Asset.findByIdAndUpdate(wo.asset, { status: "operational" });

  await recordAudit({ actor: req.user._id, action: "update", entityType: "WorkOrder", entityId: wo._id, metadata: { closed: true } });
  res.json({ workOrder: wo });
}

module.exports = {
  listWorkOrders,
  getWorkOrder,
  createWorkOrder,
  assignWorkOrder,
  acknowledgeWorkOrder,
  addEvidence,
  updateStatus,
  approveWorkOrder,
  closeWorkOrder,
};
