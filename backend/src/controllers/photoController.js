const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const db = require("../config/database");

const UPLOADS_ROOT = path.join(__dirname, "../../uploads");

function sanitizeFileName(name) {
  const baseName = path.basename(name || "photo.jpg");
  return baseName.replace(/[^a-zA-Z0-9._-]/g, "_") || "photo.jpg";
}

// POST /api/photos/upload
function uploadPhoto(req, res) {
  try {
    const userId = req.user.id;
    const {
      id,
      memory_id,
      file_name,
      sort_order = 0,
      created_at,
      data_base64,
    } = req.body || {};

    if (
      typeof memory_id !== "string" ||
      !memory_id.trim() ||
      typeof data_base64 !== "string" ||
      !data_base64.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "memory_id and data_base64 are required.",
      });
    }

    const memory = db
      .prepare("SELECT id FROM memories WHERE id = ? AND user_id = ?")
      .get(memory_id, userId);

    if (!memory) {
      return res.status(404).json({
        success: false,
        message: "Parent memory not found for this user.",
      });
    }

    const photoId =
      typeof id === "string" && id.trim() ? id.trim() : crypto.randomUUID();

    // Prevent overwriting another user's photo ID.
    const existingPhoto = db
      .prepare("SELECT id, user_id FROM memory_photos WHERE id = ?")
      .get(photoId);

    if (existingPhoto && existingPhoto.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Not allowed to modify this photo.",
      });
    }

    const safeName = sanitizeFileName(file_name || `${photoId}.jpg`);
    const targetDirectory = path.join(UPLOADS_ROOT, userId, memory_id);
    fs.mkdirSync(targetDirectory, { recursive: true });

    const storedFileName = `${photoId}_${safeName}`;
    const absoluteFilePath = path.join(targetDirectory, storedFileName);
    const relativeFilePath = path.join(userId, memory_id, storedFileName);

    const fileBuffer = Buffer.from(data_base64, "base64");
    fs.writeFileSync(absoluteFilePath, fileBuffer);

    const now = new Date().toISOString();
    const createdAtValue =
      typeof created_at === "string" && !Number.isNaN(Date.parse(created_at))
        ? created_at
        : now;

    if (existingPhoto) {
      db.prepare(
        `
        UPDATE memory_photos
        SET
          file_name = ?,
          file_path = ?,
          sort_order = ?,
          updated_at = ?,
          synced_at = ?,
          deleted = 0
        WHERE id = ? AND user_id = ?
      `,
      ).run(
        safeName,
        relativeFilePath,
        Number(sort_order) || 0,
        now,
        now,
        photoId,
        userId,
      );
    } else {
      db.prepare(
        `
        INSERT INTO memory_photos (
          id,
          memory_id,
          user_id,
          file_name,
          file_path,
          sort_order,
          created_at,
          updated_at,
          synced_at,
          deleted
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `,
      ).run(
        photoId,
        memory_id,
        userId,
        safeName,
        relativeFilePath,
        Number(sort_order) || 0,
        createdAtValue,
        now,
        now,
      );
    }

    return res.status(201).json({
      success: true,
      message: "Photo uploaded successfully.",
      photo: {
        id: photoId,
        memory_id,
        file_name: safeName,
        sort_order: Number(sort_order) || 0,
        created_at: createdAtValue,
        updated_at: now,
      },
    });
  } catch (error) {
    console.error("Upload photo error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload photo.",
    });
  }
}

// GET /api/photos/:id/file
function downloadPhotoFile(req, res) {
  try {
    const photo = db
      .prepare(
        `
        SELECT id, file_path, file_name
        FROM memory_photos
        WHERE id = ? AND user_id = ? AND deleted = 0
      `,
      )
      .get(req.params.id, req.user.id);

    if (!photo) {
      return res.status(404).json({
        success: false,
        message: "Photo not found.",
      });
    }

    const absoluteFilePath = path.resolve(UPLOADS_ROOT, photo.file_path);

    if (!absoluteFilePath.startsWith(path.resolve(UPLOADS_ROOT))) {
      return res.status(400).json({
        success: false,
        message: "Invalid photo path.",
      });
    }

    if (!fs.existsSync(absoluteFilePath)) {
      return res.status(404).json({
        success: false,
        message: "Photo file is missing on server.",
      });
    }

    return res.sendFile(absoluteFilePath);
  } catch (error) {
    console.error("Download photo error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to download photo.",
    });
  }
}

// DELETE /api/photos/:id
function deletePhoto(req, res) {
  try {
    const photo = db
      .prepare(
        `
        SELECT id, file_path
        FROM memory_photos
        WHERE id = ? AND user_id = ?
      `,
      )
      .get(req.params.id, req.user.id);

    if (!photo) {
      return res.status(200).json({
        success: true,
        message: "Photo already removed.",
      });
    }

    const now = new Date().toISOString();

    db.prepare(
      `
      UPDATE memory_photos
      SET deleted = 1, updated_at = ?, synced_at = ?
      WHERE id = ? AND user_id = ?
    `,
    ).run(now, now, req.params.id, req.user.id);

    const absoluteFilePath = path.resolve(UPLOADS_ROOT, photo.file_path);

    if (
      absoluteFilePath.startsWith(path.resolve(UPLOADS_ROOT)) &&
      fs.existsSync(absoluteFilePath)
    ) {
      fs.unlinkSync(absoluteFilePath);
    }

    return res.status(200).json({
      success: true,
      message: "Photo deleted successfully.",
    });
  } catch (error) {
    console.error("Delete photo error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete photo.",
    });
  }
}

module.exports = {
  uploadPhoto,
  downloadPhotoFile,
  deletePhoto,
};
