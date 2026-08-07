const MaintenancePlan = require("../models/MaintenancePlan");
const { recordAudit } = require("../utils/audit");

async function listPlans(req, res) {
  const { asset, status, from, to } = req.query;
  const filter = {};
  if (asset) filter.asset = asset;
  if (status) filter.status = status;
  if (from || to) {
    filter.scheduledDate = {};
    if (from) filter.scheduledDate.$gte = new Date(from);
    if (to) filter.scheduledDate.$lte = new Date(to);
  }
  const items = await MaintenancePlan.find(filter).sort({ scheduledDate: 1 }).populate("asset", "name assetType criticality");
  res.json({ items });
}

async function createPlan(req, res) {
  const plan = await MaintenancePlan.create(req.body);
  await recordAudit({ actor: req.user._id, action: "create", entityType: "MaintenancePlan", entityId: plan._id });
  res.status(201).json({ plan });
}

async function approvePlan(req, res) {
  const plan = await MaintenancePlan.findByIdAndUpdate(
    req.params.id,
    { status: "approved", approvedBy: req.user._id, approvedAt: new Date() },
    { new: true }
  );
  if (!plan) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Maintenance plan not found" } });
  await recordAudit({ actor: req.user._id, action: "update", entityType: "MaintenancePlan", entityId: plan._id, metadata: { approved: true } });
  res.json({ plan });
}

module.exports = { listPlans, createPlan, approvePlan };
