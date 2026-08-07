const express = require("express");
const ctrl = require("../controllers/supportController");
const { requireAuth, requireRole } = require("../middleware/auth");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

router.use(requireAuth);

router.post("/", asyncHandler(ctrl.createTicket));
router.get("/", asyncHandler(ctrl.listTickets));
router.post("/:id/comments", asyncHandler(ctrl.addComment));
router.patch("/:id/status", requireRole("platform_manager", "content_team", "instructor"), asyncHandler(ctrl.updateTicketStatus));

module.exports = router;
