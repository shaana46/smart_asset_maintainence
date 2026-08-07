const express = require("express");
const ctrl = require("../controllers/mentoringController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.post("/", requireRole("learner"), asyncHandler(ctrl.requestSession));
router.get("/mine", asyncHandler(ctrl.mySessions));
router.patch("/:id/status", requireRole("mentor"), asyncHandler(ctrl.updateSessionStatus));

module.exports = router;
