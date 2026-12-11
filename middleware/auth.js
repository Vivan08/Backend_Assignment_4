const { verifyToken } = require("../utils/token");

/**
 * requireAuth
 * Reads the JWT from (in priority order):
 *   1. HttpOnly cookie named by COOKIE_NAME (set on login)
 *   2. Authorization: Bearer <token> header
 * Verifies it and attaches the decoded payload to req.user.
 * Returns 403 Forbidden with { message: "No token provided" } to match
 * the lab's expected output (Fig. 2) when no token is present.
 */
function requireAuth(req, res, next) {
  const cookieName = process.env.COOKIE_NAME || "token";
  let token = req.cookies ? req.cookies[cookieName] : undefined;

  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }
  }

  if (!token) {
    return res.status(403).json({ message: "No token provided" });
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded; // { id, username, role, iat, exp }
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

/**
 * requireRole(...roles)
 * Role-based access control middleware. Use after requireAuth.
 * Example: router.delete('/:id', requireAuth, requireRole('admin'), handler)
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(403).json({ message: "No token provided" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
