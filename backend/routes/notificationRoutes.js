const express = require("express");
const ctrl = require("../controllers/notificationController");
const { requireAuth } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();
router.use(requireAuth);
router.get("/", asyncHandler(ctrl.myNotifications));
router.patch("/:id/read", asyncHandler(ctrl.markRead));

module.exports = router;
