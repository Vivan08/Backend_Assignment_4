require("dotenv").config();

const express = require("express");
const http = require("http");
const cookieParser = require("cookie-parser");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const notesRoutes = require("./routes/notes");
const registerListeners = require("./events/listeners");
const initChat = require("./socket/chat");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

const PORT = process.env.PORT || 5000;

// ---- Middleware ----
app.use(express.json());
app.use(cookieParser());
app.use(express.static("public"));

// ---- Routes ----
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error("[unhandled error]", err);
  res.status(500).json({ message: "Internal server error" });
});

// ---- Event-driven features ----
registerListeners();

// ---- Real-time chat ----
initChat(io);

// ---- Start ----
async function start() {
  await connectDB();
  server.listen(PORT, () => {
    console.log(`[server] listening on http://localhost:${PORT}`);
  });
}

start();
