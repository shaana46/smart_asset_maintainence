const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { recordAudit } = require("../utils/audit");
const { ROLES } = require("../utils/constants");

function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), roles: user.roles }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
  });
}

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : user;
  delete obj.passwordHash;
  return obj;
}

async function register(req, res) {
  const { name, email, password, roles, organisation } = req.body;

  if (!name || !email || !password || !Array.isArray(roles) || roles.length === 0) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "name, email, password and roles are required" } });
  }
  if (!roles.every((r) => ROLES.includes(r))) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "One or more roles are invalid" } });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: { code: "CONFLICT", message: "Email already registered" } });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, roles, organisation });

  await recordAudit({ actor: user._id, action: "create", entityType: "User", entityId: user._id, metadata: { self_register: true } });

  const token = signToken(user);
  res.status(201).json({ user: sanitizeUser(user), token });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "email and password are required" } });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || user.status !== "active") {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" } });
  }

  user.lastLoginAt = new Date();
  await user.save();
  await recordAudit({ actor: user._id, action: "login", entityType: "User", entityId: user._id, ip: req.ip });

  const token = signToken(user);
  res.json({ user: sanitizeUser(user), token });
}

async function me(req, res) {
  res.json({ user: sanitizeUser(req.user) });
}

module.exports = { register, login, me };
