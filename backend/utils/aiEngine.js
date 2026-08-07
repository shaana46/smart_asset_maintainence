/**
 * Rule-based decision-support engine.
 *
 * This intentionally avoids a black-box model: every score is derived from
 * observable inputs (telemetry thresholds, inspection failure counts, asset
 * age/runtime) using fixed, inspectable weights. This satisfies the brief's
 * requirement that AI outputs be explainable from "observable inputs, rules,
 * model factors, and cited evidence" with no hidden chain-of-thought, and
 * that AI act as decision-support only, never as the final authority.
 *
 * Swapping this for a trained model later only requires this file to change -
 * the AIRun schema and review workflow around it stay the same.
 */

const MODEL_VERSION = "rule-engine-v1";

// Metrics we expect telemetry to carry, and the direction that counts as "bad".
const METRIC_RULES = {
  error_rate: { badWhenAbove: 2.0, weight: 25 }, // percent
  latency_ms: { badWhenAbove: 800, weight: 15 },
  cpu_pct: { badWhenAbove: 85, weight: 15 },
  uptime_pct: { badWhenBelow: 99, weight: 25 },
};

function scoreTelemetry(readingsByMetric) {
  let deduction = 0;
  const factors = [];

  for (const [metric, rule] of Object.entries(METRIC_RULES)) {
    const latest = readingsByMetric[metric];
    if (latest == null) continue;

    if (rule.badWhenAbove != null && latest > rule.badWhenAbove) {
      deduction += rule.weight;
      factors.push(`${metric} at ${latest} exceeds threshold ${rule.badWhenAbove}`);
    }
    if (rule.badWhenBelow != null && latest < rule.badWhenBelow) {
      deduction += rule.weight;
      factors.push(`${metric} at ${latest} is below threshold ${rule.badWhenBelow}`);
    }
  }
  return { deduction, factors };
}

function scoreInspections(inspections) {
  let deduction = 0;
  const factors = [];
  const failedCount = inspections.filter((i) => i.result === "fail").length;
  const followupCount = inspections.filter((i) => i.result === "needs_followup").length;

  if (failedCount > 0) {
    deduction += Math.min(failedCount * 10, 30);
    factors.push(`${failedCount} recent inspection(s) failed`);
  }
  if (followupCount > 0) {
    deduction += Math.min(followupCount * 5, 15);
    factors.push(`${followupCount} recent inspection(s) flagged for follow-up`);
  }
  return { deduction, factors };
}

function riskLevelFromScore(score) {
  if (score >= 80) return "low";
  if (score >= 60) return "medium";
  if (score >= 35) return "high";
  return "critical";
}

/**
 * @param {object} params
 * @param {object} params.asset - Mongoose Asset document
 * @param {Array}  params.telemetry - recent Telemetry docs for this asset
 * @param {Array}  params.inspections - recent Inspection docs for this asset
 */
function runHealthAssessment({ asset, telemetry, inspections }) {
  // Reduce telemetry to latest reading per metric.
  const latestByMetric = {};
  for (const t of telemetry) {
    if (!latestByMetric[t.metric] || t.recordedAt > latestByMetric[t.metric].recordedAt) {
      latestByMetric[t.metric] = t;
    }
  }
  const readingsByMetric = Object.fromEntries(Object.entries(latestByMetric).map(([k, v]) => [k, v.value]));

  const telemetryResult = scoreTelemetry(readingsByMetric);
  const inspectionResult = scoreInspections(inspections);

  // Criticality nudges the score down further for high-stakes assets, so the
  // same raw signal produces a more cautious recommendation for critical assets.
  const criticalityPenalty = { low: 0, medium: 0, high: 5, critical: 10 }[asset.criticality] || 0;

  let score = 100 - telemetryResult.deduction - inspectionResult.deduction - criticalityPenalty;
  score = Math.max(0, Math.min(100, Math.round(score)));

  const riskLevel = riskLevelFromScore(score);

  // Confidence reflects how much evidence we actually had, not the score itself.
  const evidencePoints = telemetry.length + inspections.length;
  const confidence = Math.max(0.4, Math.min(0.95, 0.4 + evidencePoints * 0.05));

  // Simple remaining-useful-life heuristic: lower score + higher runtime -> shorter RUL.
  const baseRul = 365;
  const rulPenaltyFromScore = (100 - score) * 3;
  const runtimePenalty = Math.min(120, Math.floor((asset.runtimeHours || 0) / 500));
  const remainingUsefulLifeDays = Math.max(1, baseRul - rulPenaltyFromScore - runtimePenalty);

  const anomalyDetected = telemetryResult.factors.length > 0;

  const allFactors = [...telemetryResult.factors, ...inspectionResult.factors];
  const explanation =
    allFactors.length > 0
      ? `Health score reduced by: ${allFactors.join("; ")}.`
      : "No threshold breaches in recent telemetry or inspections; asset tracking within normal parameters.";

  const recommendedAction = buildRecommendation({ asset, riskLevel, factors: allFactors });

  return {
    modelVersion: MODEL_VERSION,
    inputSnapshot: {
      telemetrySummary: readingsByMetric,
      recentInspections: inspections.map((i) => ({ id: i._id, result: i.result, at: i.createdAt })),
      usageContext: { runtimeHours: asset.runtimeHours, criticality: asset.criticality },
    },
    output: {
      healthScore: score,
      riskLevel,
      remainingUsefulLifeDays,
      anomalyDetected,
      confidence: Number(confidence.toFixed(2)),
      explanation,
      recommendedAction,
    },
  };
}

function buildRecommendation({ asset, riskLevel, factors }) {
  const priorityByRisk = { low: "low", medium: "medium", high: "high", critical: "urgent" };
  const skillByAssetType = {
    web_platform: "backend_engineer",
    mobile_platform: "mobile_engineer",
    content_system: "content_ops",
    video_infrastructure: "media_infra_engineer",
    assessment_engine: "backend_engineer",
    support_tool: "support_ops",
  };

  if (riskLevel === "low") {
    return {
      summary: "No maintenance action required; continue routine monitoring.",
      requiredSkill: null,
      probableParts: [],
      expectedDowntimeHours: 0,
      priority: "low",
    };
  }

  return {
    summary: `Schedule ${riskLevel === "critical" ? "immediate" : "preventive"} maintenance review based on: ${factors.slice(0, 2).join("; ") || "elevated risk indicators"}.`,
    requiredSkill: skillByAssetType[asset.assetType] || "platform_engineer",
    probableParts: [],
    expectedDowntimeHours: riskLevel === "critical" ? 2 : 0.5,
    priority: priorityByRisk[riskLevel],
  };
}

module.exports = { runHealthAssessment, MODEL_VERSION };
