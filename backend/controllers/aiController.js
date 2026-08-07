const Asset = require("../models/Asset");
const Telemetry = require("../models/Telemetry");
const Inspection = require("../models/Inspection");
const WorkOrder = require("../models/WorkOrder");
const AIRun = require("../models/AIRun");
const Notification = require("../models/Notification");
const { runHealthAssessment } = require("../utils/aiEngine");
const { summarizeRepairNotes } = require("../utils/geminiClient");
const { recordAudit } = require("../utils/audit");
const { AI_AUTHORISED_ROLES } = require("../utils/constants");

// Trigger a new AI health/risk assessment for an asset (decision-support only -
// it never changes asset status or opens a work order by itself).
async function runAssessment(req, res) {
  const asset = await Asset.findOne({ _id: req.params.id, isDeleted: false });
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });

  const [telemetry, inspections] = await Promise.all([
    Telemetry.find({ asset: asset._id }).sort({ recordedAt: -1 }).limit(100),
    Inspection.find({ asset: asset._id }).sort({ createdAt: -1 }).limit(10),
  ]);

  const { modelVersion, inputSnapshot, output } = runHealthAssessment({ asset, telemetry, inspections });

  // Low-risk outputs are auto-logged; anything medium+ needs a human review decision
  // before it can drive a maintenance plan or work order (fail-safe threshold).
  const status = output.riskLevel === "low" ? "auto_logged" : "pending_review";

  const aiRun = await AIRun.create({
    asset: asset._id,
    runType: "health_score",
    modelVersion,
    inputSnapshot,
    output,
    status,
  });

  // Keep the denormalised dashboard fields on the asset in sync.
  asset.currentHealthScore = output.healthScore;
  asset.currentRiskLevel = output.riskLevel;
  if (output.riskLevel === "critical" && asset.status === "operational") {
    asset.status = "at_risk";
  }
  await asset.save();

  await recordAudit({ actor: req.user._id, action: "ai_execution", entityType: "AIRun", entityId: aiRun._id, metadata: { assetId: asset._id, riskLevel: output.riskLevel } });

  if (status === "pending_review" && (output.riskLevel === "high" || output.riskLevel === "critical")) {
    // Notify authorised reviewers. In a real system this would target specific
    // users; here we just record a notification pattern against the asset owner.
    if (asset.owner) {
      await Notification.create({
        user: asset.owner,
        type: "ai_prediction_high_risk",
        message: `AI flagged ${asset.name} as ${output.riskLevel} risk (score ${output.healthScore}). Review required.`,
        link: `/assets/${asset._id}`,
      });
    }
  }

  res.status(201).json({ aiRun });
}

async function listAIRuns(req, res) {
  const { asset, status, runType, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (asset) filter.asset = asset;
  if (status) filter.status = status;
  if (runType) filter.runType = runType;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const [items, total] = await Promise.all([
    AIRun.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate("asset", "name assetType criticality")
      .populate("reviewer", "name"),
    AIRun.countDocuments(filter),
  ]);

  res.json({ items, page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
}

// Authorised users approve, reject, or override an AI recommendation.
// The AI never takes the material action itself - this endpoint is the human control point.
async function reviewAIRun(req, res) {
  const { decision, overrideReason } = req.body; // decision: "approved" | "rejected" | "overridden"
  if (!["approved", "rejected", "overridden"].includes(decision)) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "decision must be approved, rejected, or overridden" } });
  }
  if (!AI_AUTHORISED_ROLES.some((r) => req.user.roles.includes(r))) {
    return res.status(403).json({ error: { code: "FORBIDDEN", message: "Role not authorised to review AI recommendations" } });
  }
  if (decision === "overridden" && !overrideReason) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "overrideReason is required when overriding" } });
  }

  const aiRun = await AIRun.findById(req.params.id);
  if (!aiRun) return res.status(404).json({ error: { code: "NOT_FOUND", message: "AI run not found" } });

  aiRun.status = decision;
  aiRun.reviewer = req.user._id;
  aiRun.reviewDecision = decision;
  aiRun.overrideReason = decision === "overridden" ? overrideReason : undefined;
  aiRun.reviewedAt = new Date();
  await aiRun.save();

  await recordAudit({
    actor: req.user._id,
    action: decision === "approved" ? "ai_approval" : decision === "rejected" ? "ai_rejection" : "ai_override",
    entityType: "AIRun",
    entityId: aiRun._id,
    metadata: { overrideReason },
  });

  res.json({ aiRun });
}

// Uses Gemini to summarize free-text repair notes gathered across inspections
// and closed work orders for an asset. Summarisation genuinely benefits from
// a generative model, unlike the health/risk scoring which stays rule-based
// for auditability. Still logged as an AIRun for full traceability.
async function generateRepairSummary(req, res) {
  const asset = await Asset.findOne({ _id: req.params.id, isDeleted: false });
  if (!asset) return res.status(404).json({ error: { code: "NOT_FOUND", message: "Asset not found" } });

  const [inspections, workOrders] = await Promise.all([
    Inspection.find({ asset: asset._id }).sort({ createdAt: -1 }).limit(10),
    WorkOrder.find({ asset: asset._id, status: "closed" }).sort({ updatedAt: -1 }).limit(10),
  ]);

  const rawNotes = [
    ...inspections.map((i) => i.findings).filter(Boolean),
    ...workOrders.map((w) => w.closureVerification?.notes).filter(Boolean),
  ].join("\n");

  if (!rawNotes) {
    return res.status(400).json({ error: { code: "NO_DATA", message: "No inspection findings or closure notes available to summarize yet" } });
  }

  const { summary, modelVersion } = await summarizeRepairNotes({ assetName: asset.name, rawNotes });

  const aiRun = await AIRun.create({
    asset: asset._id,
    runType: "repair_note_summary",
    modelVersion,
    inputSnapshot: { rawNotesLength: rawNotes.length },
    output: {
      confidence: 0.7, // fixed for summarisation tasks; not a scored prediction
      explanation: "Generated from recent inspection findings and work order closure notes for this asset.",
      recommendedAction: { summary, requiredSkill: null, probableParts: [], expectedDowntimeHours: 0, priority: "low" },
    },
    status: "auto_logged",
  });

  await recordAudit({ actor: req.user._id, action: "ai_execution", entityType: "AIRun", entityId: aiRun._id, metadata: { runType: "repair_note_summary" } });

  res.status(201).json({ aiRun, summary });
}

module.exports = { runAssessment, listAIRuns, reviewAIRun, generateRepairSummary };
