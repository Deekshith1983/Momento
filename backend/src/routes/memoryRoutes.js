const express = require("express");

const authenticateToken = require("../middleware/authMiddleware");

const {
  createMemory,
  getMemories,
  getMemoryById,
  updateMemory,
  deleteMemory,
} = require("../controllers/memoryController");

const router = express.Router();

// Every route in this file requires a valid JWT.
router.use(authenticateToken);

router.post("/", createMemory);
router.get("/", getMemories);
router.get("/:id", getMemoryById);
router.put("/:id", updateMemory);
router.delete("/:id", deleteMemory);

module.exports = router;
