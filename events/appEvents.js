const { EventEmitter } = require("events");

/**
 * A single shared EventEmitter instance.
 * Controllers "emit" domain events (user.registered, note.created, etc.)
 * and listeners.js "listens" for them to perform side effects
 * (logging, auditing, notifications) in a decoupled, event-driven way.
 */
class AppEventEmitter extends EventEmitter {}

const appEvents = new AppEventEmitter();

module.exports = appEvents;
