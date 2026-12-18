const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dataDirectory = path.join(__dirname, "../../data");

if (!fs.existsSync(dataDirectory)) {
  fs.mkdirSync(dataDirectory, { recursive: true });
}

const databasePath = path.join(dataDirectory, "memory-map.sqlite");

const db = new Database(databasePath);

// Enable foreign-key relationships.
db.pragma("foreign_keys = ON");

// Improve reliability when the database is accessed.
db.pragma("journal_mode = WAL");

// Create the database tables if they do not already exist.
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memories (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    memory_date TEXT NOT NULL,
    category TEXT NOT NULL CHECK (
      category IN ('Travel', 'Family', 'Milestone', 'Food', 'Other')
    ),
    latitude REAL,
    longitude REAL,
    location_name TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    synced_at TEXT,
    deleted INTEGER NOT NULL DEFAULT 0,

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_memories_user_date
  ON memories(user_id, memory_date);

  CREATE INDEX IF NOT EXISTS idx_memories_updated_at
  ON memories(user_id, updated_at);

  CREATE TABLE IF NOT EXISTS memory_photos (
    id TEXT PRIMARY KEY,
    memory_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    synced_at TEXT NOT NULL,
    deleted INTEGER NOT NULL DEFAULT 0,

    FOREIGN KEY (memory_id)
      REFERENCES memories(id)
      ON DELETE CASCADE,

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_memory_photos_memory
  ON memory_photos(memory_id);
`);

function ensureSyncedAtColumn(tableName) {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
  const hasSyncedAt = columns.some((col) => col.name === "synced_at");

  if (!hasSyncedAt) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN synced_at TEXT`);
    db.exec(
      `UPDATE ${tableName} SET synced_at = updated_at WHERE synced_at IS NULL`,
    );
  }
}

// Add synced_at to existing tables if upgrading from an earlier schema.
ensureSyncedAtColumn("memories");
ensureSyncedAtColumn("memory_photos");

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_memories_user_synced
  ON memories(user_id, synced_at);

  CREATE INDEX IF NOT EXISTS idx_memory_photos_user_synced
  ON memory_photos(user_id, synced_at);
`);

console.log("SQLite database connected successfully.");

module.exports = db;
