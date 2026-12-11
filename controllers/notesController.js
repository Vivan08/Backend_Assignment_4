const Note = require("../models/Note");
const appEvents = require("../events/appEvents");

// GET /api/notes  (protected) - only the caller's own notes, admins see all
async function getNotes(req, res) {
  try {
    const filter = req.user.role === "admin" ? {} : { owner: req.user.id };
    const notes = await Note.find(filter).sort({ createdAt: -1 });
    return res.status(200).json(notes);
  } catch (err) {
    console.error("[getNotes] error:", err.message);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// GET /api/notes/:id  (protected, owner or admin only)
async function getNoteById(req, res) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });

    if (note.owner.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    return res.status(200).json(note);
  } catch (err) {
    return res.status(400).json({ message: "Invalid note id" });
  }
}

// POST /api/notes  (protected)
async function createNote(req, res) {
  try {
    const { title, content } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: "title and content are required" });
    }

    const note = await Note.create({
      title,
      content,
      owner: req.user.id,
    });

    appEvents.emit("note.created", { noteId: note._id.toString(), owner: req.user.id });

    return res.status(201).json(note);
  } catch (err) {
    console.error("[createNote] error:", err.message);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// PUT /api/notes/:id  (protected, owner or admin only)
async function updateNote(req, res) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });

    if (note.owner.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    const { title, content } = req.body;
    if (title !== undefined) note.title = title;
    if (content !== undefined) note.content = content;
    await note.save();

    appEvents.emit("note.updated", { noteId: note._id.toString(), owner: note.owner.toString() });

    return res.status(200).json(note);
  } catch (err) {
    console.error("[updateNote] error:", err.message);
    return res.status(400).json({ message: "Invalid request" });
  }
}

// DELETE /api/notes/:id  (protected, owner or admin only)
async function deleteNote(req, res) {
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });

    if (note.owner.toString() !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    await note.deleteOne();

    appEvents.emit("note.deleted", { noteId: req.params.id, owner: note.owner.toString() });

    return res.status(200).json({ message: "Note deleted" });
  } catch (err) {
    console.error("[deleteNote] error:", err.message);
    return res.status(400).json({ message: "Invalid request" });
  }
}

module.exports = { getNotes, getNoteById, createNote, updateNote, deleteNote };
