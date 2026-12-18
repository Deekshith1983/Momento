const crypto = require("crypto");
const db = require("../config/database");
const { validateMemoryFields } = require("../utils/memoryValidation");

function createMemory(req, res) {
  try {
    const errors = validateMemoryFields(req.body, true);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid memory details.",
        errors,
      });
    }

    const {
      title,
      description = "",
      memory_date,
      category,
      latitude = null,
      longitude = null,
      location_name = null,
    } = req.body;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    db.prepare(
      `
      INSERT INTO memories (
        id,
        user_id,
        title,
        description,
        memory_date,
        category,
        latitude,
        longitude,
        location_name,
        created_at,
        updated_at,
        synced_at,
        deleted
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `,
    ).run(
      id,
      req.user.id,
      title.trim(),
      description,
      memory_date,
      category,
      latitude,
      longitude,
      location_name,
      now,
      now,
      now,
    );

    const memory = db
      .prepare(
        `
      SELECT *
      FROM memories
      WHERE id = ? AND user_id = ?
    `,
      )
      .get(id, req.user.id);

    return res.status(201).json({
      success: true,
      message: "Memory created successfully.",
      memory,
    });
  } catch (error) {
    console.error("Create memory error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create memory.",
    });
  }
}

function getMemories(req, res) {
  try {
    const memories = db
      .prepare(
        `
      SELECT *
      FROM memories
      WHERE user_id = ? AND deleted = 0
      ORDER BY memory_date DESC, created_at DESC
    `,
      )
      .all(req.user.id);

    return res.status(200).json({
      success: true,
      count: memories.length,
      memories,
    });
  } catch (error) {
    console.error("Get memories error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve memories.",
    });
  }
}

function getMemoryById(req, res) {
  try {
    const memory = db
      .prepare(
        `
      SELECT *
      FROM memories
      WHERE id = ? AND user_id = ? AND deleted = 0
    `,
      )
      .get(req.params.id, req.user.id);

    if (!memory) {
      return res.status(404).json({
        success: false,
        message: "Memory not found.",
      });
    }

    return res.status(200).json({
      success: true,
      memory,
    });
  } catch (error) {
    console.error("Get memory error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve memory.",
    });
  }
}

function updateMemory(req, res) {
  try {
    const errors = validateMemoryFields(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid memory details.",
        errors,
      });
    }

    const allowedFields = [
      "title",
      "description",
      "memory_date",
      "category",
      "latitude",
      "longitude",
      "location_name",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === "title" && typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update.",
      });
    }

    const existingMemory = db
      .prepare(
        `
      SELECT id
      FROM memories
      WHERE id = ? AND user_id = ? AND deleted = 0
    `,
      )
      .get(req.params.id, req.user.id);

    if (!existingMemory) {
      return res.status(404).json({
        success: false,
        message: "Memory not found.",
      });
    }

    const fields = Object.keys(updates);

    const setClause = fields.map((field) => `${field} = ?`).join(", ");

    const values = fields.map((field) => updates[field]);

    const now = new Date().toISOString();

    db.prepare(
      `
      UPDATE memories
      SET ${setClause}, updated_at = ?, synced_at = ?
      WHERE id = ? AND user_id = ? AND deleted = 0
    `,
    ).run(...values, now, now, req.params.id, req.user.id);

    const updatedMemory = db
      .prepare(
        `
      SELECT *
      FROM memories
      WHERE id = ? AND user_id = ?
    `,
      )
      .get(req.params.id, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Memory updated successfully.",
      memory: updatedMemory,
    });
  } catch (error) {
    console.error("Update memory error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update memory.",
    });
  }
}

function deleteMemory(req, res) {
  try {
    const existingMemory = db
      .prepare(
        `
      SELECT id
      FROM memories
      WHERE id = ? AND user_id = ? AND deleted = 0
    `,
      )
      .get(req.params.id, req.user.id);

    if (!existingMemory) {
      return res.status(404).json({
        success: false,
        message: "Memory not found.",
      });
    }

    const now = new Date().toISOString();

    db.prepare(
      `
      UPDATE memories
      SET deleted = 1, updated_at = ?, synced_at = ?
      WHERE id = ? AND user_id = ?
    `,
    ).run(now, now, req.params.id, req.user.id);

    return res.status(200).json({
      success: true,
      message: "Memory deleted successfully.",
    });
  } catch (error) {
    console.error("Delete memory error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete memory.",
    });
  }
}

module.exports = {
  createMemory,
  getMemories,
  getMemoryById,
  updateMemory,
  deleteMemory,
};
