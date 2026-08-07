// Roles across both the LMS side and the Asset Reliability side of the platform.
const ROLES = [
  "learner",
  "instructor",
  "content_team",
  "mentor",
  "enterprise_client",
  "platform_manager",
  "maintenance_admin",
  "technician",
  "operations_manager",
  "vendor",
];

// Roles that are allowed to approve/reject/override AI recommendations
// and perform other "material actions" per the brief's decision-support requirement.
const AI_AUTHORISED_ROLES = ["platform_manager", "maintenance_admin", "operations_manager"];

const ASSET_TYPES = [
  "web_platform",
  "mobile_platform",
  "content_system",
  "video_infrastructure",
  "assessment_engine",
  "support_tool",
];

const ASSET_CRITICALITY = ["low", "medium", "high", "critical"];

const ASSET_STATUS = ["operational", "degraded", "at_risk", "down", "in_maintenance"];

const WORK_ORDER_STATUS = ["open", "assigned", "in_progress", "diagnosed", "repaired", "closed", "cancelled"];

const WORK_ORDER_PRIORITY = ["low", "medium", "high", "urgent"];

const AI_RUN_TYPES = ["health_score", "remaining_useful_life", "anomaly_detection", "defect_recognition", "repair_note_summary"];

const AI_RUN_STATUS = ["pending_review", "approved", "rejected", "overridden", "auto_logged"];

const MAINTENANCE_PLAN_TYPES = ["preventive", "corrective"];

module.exports = {
  ROLES,
  AI_AUTHORISED_ROLES,
  ASSET_TYPES,
  ASSET_CRITICALITY,
  ASSET_STATUS,
  WORK_ORDER_STATUS,
  WORK_ORDER_PRIORITY,
  AI_RUN_TYPES,
  AI_RUN_STATUS,
  MAINTENANCE_PLAN_TYPES,
};
