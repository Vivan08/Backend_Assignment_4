const appEvents = require("./appEvents");

/**
 * Registers all event listeners. Called once from server.js at startup.
 * Keeping listeners in one place demonstrates Node's EventEmitter pattern
 * cleanly separated from business logic in the controllers.
 */
function registerListeners() {
  appEvents.on("user.registered", ({ username, email, id }) => {
    console.log(`[event:user.registered] "${username}" (${email}) -> id=${id}`);
  });

  appEvents.on("user.login", ({ username, id }) => {
    console.log(`[event:user.login] "${username}" (id=${id}) logged in at ${new Date().toISOString()}`);
  });

  appEvents.on("note.created", ({ noteId, owner }) => {
    console.log(`[event:note.created] note ${noteId} created by user ${owner}`);
  });

  appEvents.on("note.updated", ({ noteId, owner }) => {
    console.log(`[event:note.updated] note ${noteId} updated by user ${owner}`);
  });

  appEvents.on("note.deleted", ({ noteId, owner }) => {
    console.log(`[event:note.deleted] note ${noteId} deleted by user ${owner}`);
  });

  appEvents.on("chat.message", ({ room, username, message }) => {
    console.log(`[event:chat.message] [${room}] ${username}: ${message}`);
  });

  appEvents.on("chat.userConnected", ({ socketId, room }) => {
    console.log(`[event:chat.userConnected] ${socketId} joined room "${room}"`);
  });

  appEvents.on("chat.userDisconnected", ({ socketId }) => {
    console.log(`[event:chat.userDisconnected] ${socketId} disconnected`);
  });
}

module.exports = registerListeners;
