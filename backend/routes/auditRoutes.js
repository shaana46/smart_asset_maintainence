const express = require("express");
const { listAuditLogs } = require("../controllers/auditController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use(requireAuth);
router.get("/", requireRole("platform_manager", "maintenance_admin", "operations_manager"), asyncHandler(listAuditLogs));

module.exports = router;
