const bcrypt = require("bcrypt");
const User = require("../models/User");
const { signToken } = require("../utils/token");
const appEvents = require("../events/appEvents");

const SALT_ROUNDS = 10;
const COOKIE_NAME = process.env.COOKIE_NAME || "token";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 1000, // 1 hour, keep roughly in sync with JWT_EXPIRES_IN
  };
}

// POST /api/auth/signup
async function signup(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "username, email and password are required" });
    }
    if (password.length < 4) {
      return res.status(400).json({ message: "password must be at least 4 characters" });
    }

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      return res.status(409).json({ message: "Username or email already in use" });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      username,
      email,
      passwordHash,
      role: "user",
    });

    appEvents.emit("user.registered", {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    });

    // Matches the lab's expected Fig.1 response shape
    return res.status(201).json({
      message: "User registered",
      id: user._id,
      username: user.username,
      email: user.email,
    });
  } catch (err) {
    console.error("[signup] error:", err.message);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = signToken({
      id: user._id.toString(),
      username: user.username,
      role: user.role,
    });

    res.cookie(COOKIE_NAME, token, cookieOptions());

    appEvents.emit("user.login", {
      id: user._id.toString(),
      username: user.username,
    });

    return res.status(200).json({
      message: "Login successful",
      token, // also returned in body so API clients (Postman) can use Bearer auth
      user: user.toSafeJSON(),
    });
  } catch (err) {
    console.error("[login] error:", err.message);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// POST /api/auth/logout
function logout(req, res) {
  res.clearCookie(COOKIE_NAME);
  return res.status(200).json({ message: "Logged out" });
}

// GET /api/auth/me  (protected)
async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json(user.toSafeJSON());
}

module.exports = { signup, login, logout, me };
