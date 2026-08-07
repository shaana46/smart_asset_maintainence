const jwt = require("jsonwebtoken");
const User = require("../models/User");

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Missing bearer token" } });
    }
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("-passwordHash");
    if (!user || user.status !== "active") {
      return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid session" } });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: { code: "UNAUTHENTICATED", message: "Invalid or expired token" } });
  }
}

// Server-side permission enforcement: pass allowed roles per route.
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    const userRoles = req.user?.roles || [];
    const isAllowed = userRoles.some((r) => allowedRoles.includes(r));
    if (!isAllowed) {
      return res.status(403).json({ error: { code: "FORBIDDEN", message: "Insufficient role for this action" } });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
