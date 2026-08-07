const express = require("express");
const ctrl = require("../controllers/maintenancePlanController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const MANAGE_ROLES = ["maintenance_admin", "operations_manager", "platform_manager"];

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listPlans));
router.post("/", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.createPlan));
router.post("/:id/approve", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.approvePlan));

module.exports = router;
