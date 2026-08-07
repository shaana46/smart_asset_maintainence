const express = require("express");
const ctrl = require("../controllers/courseController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
const CONTENT_ROLES = ["content_team", "instructor", "platform_manager"];

router.use(requireAuth);

router.get("/", asyncHandler(ctrl.listCourses));
router.get("/:id", asyncHandler(ctrl.getCourse));
router.post("/", requireRole(...CONTENT_ROLES), asyncHandler(ctrl.createCourse));
router.patch("/:id", requireRole(...CONTENT_ROLES), asyncHandler(ctrl.updateCourse));

module.exports = router;
