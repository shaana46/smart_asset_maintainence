const express = require("express");
const ctrl = require("../controllers/assetController");
const { requireAuth, requireRole } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { createAssetSchema, telemetrySchema } = require("../utils/schemas");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const MANAGE_ROLES = ["maintenance_admin", "operations_manager", "platform_manager"];

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listAssets));
router.get("/:id", asyncHandler(ctrl.getAsset));
router.post("/", requireRole(...MANAGE_ROLES), validateBody(createAssetSchema), asyncHandler(ctrl.createAsset));
router.patch("/:id", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.updateAsset));
router.delete("/:id", requireRole(...MANAGE_ROLES), asyncHandler(ctrl.deleteAsset));
router.post("/:id/telemetry", requireRole(...MANAGE_ROLES, "technician", "vendor"), validateBody(telemetrySchema), asyncHandler(ctrl.ingestTelemetry));

module.exports = router;
