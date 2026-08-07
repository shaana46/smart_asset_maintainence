const Inspection = require("../models/Inspection");
const { recordAudit } = require("../utils/audit");

async function listInspections(req, res) {
  const { asset, result, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (asset) filter.asset = asset;
  if (result) filter.result = result;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    Inspection.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("asset", "name assetType")
      .populate("inspector", "name"),
    Inspection.countDocuments(filter),
  ]);

  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

async function createInspection(req, res) {
  const inspection = await Inspection.create({ ...req.body, inspector: req.user._id });
  await recordAudit({ actor: req.user._id, action: "create", entityType: "Inspection", entityId: inspection._id });
  res.status(201).json({ inspection });
}

module.exports = { listInspections, createInspection };
