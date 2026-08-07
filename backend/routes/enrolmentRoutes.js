const express = require("express");
const ctrl = require("../controllers/enrolmentController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.post("/", requireRole("learner"), asyncHandler(ctrl.enrol));
router.get("/mine", requireRole("learner"), asyncHandler(ctrl.myEnrolments));
router.patch("/:id/progress", requireRole("learner"), asyncHandler(ctrl.updateProgress));

module.exports = router;
