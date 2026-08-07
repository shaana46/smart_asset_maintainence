const express = require("express");
const ctrl = require("../controllers/assessmentController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.get("/:id", asyncHandler(ctrl.getAssessment));
router.post("/:id/attempt", requireRole("learner"), asyncHandler(ctrl.submitAttempt));

module.exports = router;
