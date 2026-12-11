const { verifyToken } = require("../utils/token");
const appEvents = require("../events/appEvents");

/**
 * Wires up Socket.IO real-time chat.
 * Connections must present a valid JWT (via auth payload or query string),
 * so chat is restricted to authenticated users just like the REST API.
 */
function initChat(io) {
  // Socket.IO middleware: verify JWT before allowing the handshake
  io.use((socket, next) => {
    const token =
      (socket.handshake.auth && socket.handshake.auth.token) ||
      socket.handshake.query.token;

    if (!token) {
      return next(new Error("No token provided"));
    }

    try {
      const decoded = verifyToken(token);
      socket.user = decoded; // { id, username, role }
      return next();
    } catch (err) {
      return next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const room = (socket.handshake.auth && socket.handshake.auth.room) || "general";
    socket.join(room);

    console.log(`User connected: ${socket.id}`);
    console.log(`${socket.id} joined room ${room}`);
    appEvents.emit("chat.userConnected", { socketId: socket.id, room });

    io.to(room).emit("system", {
      message: `${socket.user.username} joined ${room}`,
      timestamp: new Date().toISOString(),
    });

    // Incoming chat message: { room, message }
    socket.on("chat:message", ({ room: targetRoom, message }) => {
      const finalRoom = targetRoom || room;
      const payload = {
        username: socket.user.username,
        message,
        room: finalRoom,
        timestamp: new Date().toISOString(),
      };

      console.log(`[${finalRoom}] ${socket.user.username}: ${message}`);
      appEvents.emit("chat.message", {
        room: finalRoom,
        username: socket.user.username,
        message,
      });

      io.to(finalRoom).emit("chat:message", payload);
    });

    socket.on("typing", ({ room: targetRoom }) => {
      socket.to(targetRoom || room).emit("typing", { username: socket.user.username });
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.id}`);
      appEvents.emit("chat.userDisconnected", { socketId: socket.id });
      io.to(room).emit("system", {
        message: `${socket.user.username} left ${room}`,
        timestamp: new Date().toISOString(),
      });
    });
  });
}

module.exports = initChat;
