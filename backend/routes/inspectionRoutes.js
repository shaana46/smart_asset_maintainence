const express = require("express");
const ctrl = require("../controllers/inspectionController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listInspections));
router.post("/", requireRole("technician", "maintenance_admin", "operations_manager"), asyncHandler(ctrl.createInspection));

module.exports = router;
