const express = require("express");
const rateLimit = require("express-rate-limit");
const { register, login, me } = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { registerSchema, loginSchema } = require("../utils/schemas");
const asyncHandler = require("../utils/asyncHandler");

const router = express.Router();

// Rate-limit sensitive auth endpoints against brute force / credential stuffing.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

router.post("/register", authLimiter, validateBody(registerSchema), asyncHandler(register));
router.post("/login", authLimiter, validateBody(loginSchema), asyncHandler(login));
router.get("/me", requireAuth, asyncHandler(me));

module.exports = router;
