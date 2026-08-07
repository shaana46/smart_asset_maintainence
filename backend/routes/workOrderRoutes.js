const express = require("express");
const ctrl = require("../controllers/workOrderController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const MANAGE_ROLES = ["maintenance_admin", "operations_manager", "platform_manager"];

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listWorkOrders));
router.get("/:id", asyncHandler(ctrl.getWorkOrder));
router.post("/", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.createWorkOrder));
router.post("/:id/assign", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.assignWorkOrder));
router.post("/:id/acknowledge", requireRole("technician"), asyncHandler(ctrl.acknowledgeWorkOrder));
router.post("/:id/evidence", requireRole("technician", ...MANAGE_ROLES), asyncHandler(ctrl.addEvidence));
router.patch("/:id/status", requireRole("technician", ...MANAGE_ROLES), asyncHandler(ctrl.updateStatus));
router.post("/:id/approve", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.approveWorkOrder));
router.post("/:id/close", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.closeWorkOrder));

module.exports = router;
