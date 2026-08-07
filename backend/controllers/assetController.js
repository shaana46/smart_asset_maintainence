const Asset = require("../models/Asset");
const Telemetry = require("../models/Telemetry");
const Inspection = require("../models/Inspection");
const WorkOrder = require("../models/WorkOrder");
const { recordAudit } = require("../utils/audit");

async function listAssets(req, res) {
  const { assetType, status, criticality, q, page = 1, limit = 20, sortBy = "createdAt", sortDir = "desc" } = req.query;

  const filter = { isDeleted: false };
  if (assetType) filter.assetType = assetType;
  if (status) filter.status = status;
  if (criticality) filter.criticality = criticality;
  if (q) filter.$text = { $search: q };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Asset.find(filter)
      .sort({ [sortBy]: sortDir === "asc" ? 1 : -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("owner", "name email")
      .lean(),
    Asset.countDocuments(filter),
  ]);

  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

async function getAsset(req, res) {
  const asset = await Asset.findOne({ _id: req.params.id, isDeleted: false }).populate("owner", "name email");
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });

  const [recentTelemetry, recentInspections, openWorkOrders] = await Promise.all([
    Telemetry.find({ asset: asset._id }).sort({ recordedAt: -1 }).limit(50),
    Inspection.find({ asset: asset._id }).sort({ createdAt: -1 }).limit(10).populate("inspector", "name"),
    WorkOrder.find({ asset: asset._id, status: { $ne: "closed" } }).sort({ createdAt: -1 }),
  ]);

  await recordAudit({ actor: req.user._id, action: "data_access", entityType: "Asset", entityId: asset._id });

  res.json({ asset, recentTelemetry, recentInspections, openWorkOrders });
}

async function createAsset(req, res) {
  const asset = await Asset.create({ ...req.body, organisation: req.body.organisation || req.user.organisation });
  await recordAudit({ actor: req.user._id, action: "create", entityType: "Asset", entityId: asset._id, metadata: req.body });
  res.status(201).json({ asset });
}

async function updateAsset(req, res) {
  const asset = await Asset.findOneAndUpdate({ _id: req.params.id, isDeleted: false }, req.body, { new: true, runValidators: true });
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });
  await recordAudit({ actor: req.user._id, action: "update", entityType: "Asset", entityId: asset._id, metadata: req.body });
  res.json({ asset });
}

async function deleteAsset(req, res) {
  // Soft delete, as required for records that may need retention/audit later.
  const asset = await Asset.findOneAndUpdate({ _id: req.params.id }, { isDeleted: true }, { new: true });
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });
  await recordAudit({ actor: req.user._id, action: "delete", entityType: "Asset", entityId: asset._id });
  res.json({ success: true });
}

// Simulated telemetry ingestion endpoint - stands in for an IoT gateway / SCADA feed / webhook.
async function ingestTelemetry(req, res) {
  const { metric, value, unit, source } = req.body;
  if (!metric || value == null) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "metric and value are required" } });
  }
  const asset = await Asset.findOne({ _id: req.params.id, isDeleted: false });
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });

  const reading = await Telemetry.create({ asset: asset._id, metric, value, unit, source: source || "simulated" });
  res.status(201).json({ reading });
}

module.exports = { listAssets, getAsset, createAsset, updateAsset, deleteAsset, ingestTelemetry };
