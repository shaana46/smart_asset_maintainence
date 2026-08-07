const express = require("express");
const ctrl = require("../controllers/partController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const MANAGE_ROLES = ["maintenance_admin", "operations_manager", "platform_manager", "vendor"];

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listParts));
router.post("/", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.createPart));
router.post("/:id/reserve", requireRole("maintenance_admin", "operations_manager", "technician"), asyncHandler(ctrl.reservePart));

module.exports = router;
