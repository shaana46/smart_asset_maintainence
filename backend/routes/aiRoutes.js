const express = require("express");
const ctrl = require("../controllers/aiController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const MANAGE_ROLES = ["maintenance_admin", "operations_manager", "platform_manager"];

router.use(requireAuth);

router.post("/assets/:id/run", requireRole(...MANAGE_ROLES, "technician"), asyncHandler(ctrl.runAssessment));
router.post("/assets/:id/summarize", requireRole(...MANAGE_ROLES, "technician"), asyncHandler(ctrl.generateRepairSummary));
router.get("/", asyncHandler(ctrl.listAIRuns));
router.post("/:id/review", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.reviewAIRun));

module.exports = router;
