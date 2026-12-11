const express = require("express");
const router = express.Router();
const {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
} = require("../controllers/notesController");
const { requireAuth, requireRole } = require("../middleware/auth");
const Note = require("../models/Note");

// All notes routes require a valid JWT
router.use(requireAuth);

router.get("/", getNotes);
router.get("/:id", getNoteById);
router.post("/", createNote);
router.put("/:id", updateNote);
router.delete("/:id", deleteNote);

// Example RBAC-only route: admins can wipe all notes
router.delete("/", requireRole("admin"), async (req, res) => {
  await Note.deleteMany({});
  return res.status(200).json({ message: "All notes deleted (admin action)" });
});

module.exports = router;
