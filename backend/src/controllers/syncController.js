const db = require("../config/database");
const { validateMemoryFields } = require("../utils/memoryValidation");

// Compare ISO timestamps for Last-Write-Wins conflict resolution.
function isServerNewer(serverUpdatedAt, clientUpdatedAt) {
  const serverTime = Date.parse(serverUpdatedAt);
  const clientTime = Date.parse(clientUpdatedAt);

  if (Number.isNaN(serverTime) || Number.isNaN(clientTime)) {
    return false;
  }

  return serverTime > clientTime;
}

// POST /api/sync/push
function pushChanges(req, res) {
  try {
    const changes = req.body?.changes;

    if (!Array.isArray(changes)) {
      return res.status(400).json({
        success: false,
        message: "changes must be an array.",
      });
    }

    const userId = req.user.id;
    const serverNow = new Date().toISOString();

    const syncedIds = [];
    const conflicts = [];
    const failed = [];

    const selectExistingStmt = db.prepare(
      "SELECT * FROM memories WHERE id = ?",
    );

    const insertMemoryStmt = db.prepare(`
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
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const updateMemoryStmt = db.prepare(`
      UPDATE memories
      SET
        title = ?,
        description = ?,
        memory_date = ?,
        category = ?,
        latitude = ?,
        longitude = ?,
        location_name = ?,
        updated_at = ?,
        synced_at = ?,
        deleted = ?
      WHERE id = ? AND user_id = ?
    `);

    const softDeleteStmt = db.prepare(`
      UPDATE memories
      SET
        deleted = 1,
        updated_at = ?,
        synced_at = ?
      WHERE id = ? AND user_id = ?
    `);

    const applyBatch = db.transaction(() => {
      for (const item of changes) {
        const operation = item?.operation;
        const memory = item?.memory;
        const memoryId = memory?.id;

        if (
          typeof memoryId !== "string" ||
          !memoryId.trim() ||
          !["create", "update", "delete"].includes(operation)
        ) {
          failed.push({
            memoryId: typeof memoryId === "string" ? memoryId : "unknown",
            message: "Invalid sync change payload.",
          });
          continue;
        }

        const existing = selectExistingStmt.get(memoryId);

        if (existing && existing.user_id !== userId) {
          failed.push({
            memoryId,
            message: "Memory belongs to another user.",
          });
          continue;
        }

        const clientUpdatedAt =
          typeof memory.updated_at === "string" &&
          !Number.isNaN(Date.parse(memory.updated_at))
            ? memory.updated_at
            : serverNow;

        // Last-Write-Wins: if server copy is strictly newer, server wins.
        if (existing && isServerNewer(existing.updated_at, clientUpdatedAt)) {
          conflicts.push(existing);
          continue;
        }

        if (operation === "delete") {
          if (existing) {
            softDeleteStmt.run(clientUpdatedAt, serverNow, memoryId, userId);
          }

          syncedIds.push(memoryId);
          continue;
        }

        const validationErrors = validateMemoryFields(memory, true);

        if (validationErrors.length > 0) {
          failed.push({
            memoryId,
            message: validationErrors.join(" "),
          });
          continue;
        }

        const title = memory.title.trim();
        const description =
          typeof memory.description === "string" ? memory.description : "";
        const latitude = memory.latitude ?? null;
        const longitude = memory.longitude ?? null;
        const locationName = memory.location_name ?? null;
        const createdAt =
          typeof memory.created_at === "string" &&
          !Number.isNaN(Date.parse(memory.created_at))
            ? memory.created_at
            : clientUpdatedAt;
        const deleted = memory.deleted ? 1 : 0;

        if (existing) {
          updateMemoryStmt.run(
            title,
            description,
            memory.memory_date,
            memory.category,
            latitude,
            longitude,
            locationName,
            clientUpdatedAt,
            serverNow,
            deleted,
            memoryId,
            userId,
          );
        } else {
          insertMemoryStmt.run(
            memoryId,
            userId,
            title,
            description,
            memory.memory_date,
            memory.category,
            latitude,
            longitude,
            locationName,
            createdAt,
            clientUpdatedAt,
            serverNow,
            deleted,
          );
        }

        syncedIds.push(memoryId);
      }
    });

    applyBatch();

    return res.status(200).json({
      success: true,
      syncedIds,
      conflicts,
      failed,
      serverTime: serverNow,
    });
  } catch (error) {
    console.error("Sync push error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to push sync changes.",
    });
  }
}

// GET /api/sync/pull?since=<ISO_TIMESTAMP>
function pullChanges(req, res) {
  try {
    const userId = req.user.id;
    const sinceParam =
      typeof req.query.since === "string" ? req.query.since.trim() : "";

    const hasValidSince =
      sinceParam.length > 0 && !Number.isNaN(Date.parse(sinceParam));

    const serverNow = new Date().toISOString();

    const memories = hasValidSince
      ? db
          .prepare(
            `
            SELECT *
            FROM memories
            WHERE user_id = ? AND synced_at > ?
            ORDER BY synced_at ASC
          `,
          )
          .all(userId, sinceParam)
      : db
          .prepare(
            `
            SELECT *
            FROM memories
            WHERE user_id = ?
            ORDER BY memory_date DESC, created_at DESC
          `,
          )
          .all(userId);

    const photos = hasValidSince
      ? db
          .prepare(
            `
            SELECT id, memory_id, file_name, sort_order, created_at, updated_at, deleted
            FROM memory_photos
            WHERE user_id = ? AND synced_at > ?
            ORDER BY sort_order ASC, created_at ASC
          `,
          )
          .all(userId, sinceParam)
      : db
          .prepare(
            `
            SELECT id, memory_id, file_name, sort_order, created_at, updated_at, deleted
            FROM memory_photos
            WHERE user_id = ? AND deleted = 0
            ORDER BY sort_order ASC, created_at ASC
          `,
          )
          .all(userId);

    return res.status(200).json({
      success: true,
      memories,
      photos,
      serverTime: serverNow,
    });
  } catch (error) {
    console.error("Sync pull error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to pull sync changes.",
    });
  }
}

module.exports = {
  pushChanges,
  pullChanges,
};
