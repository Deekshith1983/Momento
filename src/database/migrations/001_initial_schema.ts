import type { SQLiteDatabase } from "expo-sqlite";

export async function migrateDatabase(db: SQLiteDatabase) {
  const DATABASE_VERSION = 1;

  const result = await db.getFirstAsync<{
    user_version: number;
  }>("PRAGMA user_version");

  let currentVersion = result?.user_version ?? 0;

  if (currentVersion >= DATABASE_VERSION) {
    return;
  }

  await db.withTransactionAsync(async () => {
    if (currentVersion === 0) {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS memories (
          id TEXT PRIMARY KEY NOT NULL,

          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',

          memory_date TEXT NOT NULL,

          category TEXT NOT NULL CHECK (
            category IN (
              'Travel',
              'Family',
              'Milestone',
              'Food',
              'Other'
            )
          ),

          latitude REAL,
          longitude REAL,
          location_name TEXT,

          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,

          deleted INTEGER NOT NULL DEFAULT 0
            CHECK (deleted IN (0, 1)),

          sync_status TEXT NOT NULL DEFAULT 'pending'
            CHECK (
              sync_status IN (
                'pending',
                'synced',
                'conflict'
              )
            )
        );

        CREATE TABLE IF NOT EXISTS memory_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,

          memory_id TEXT NOT NULL,

          file_path TEXT NOT NULL,

          sort_order INTEGER NOT NULL DEFAULT 0,

          created_at TEXT NOT NULL,

          FOREIGN KEY (memory_id)
            REFERENCES memories(id)
            ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS sync_queue (
          id INTEGER PRIMARY KEY AUTOINCREMENT,

          memory_id TEXT NOT NULL UNIQUE,

          operation TEXT NOT NULL CHECK (
            operation IN (
              'create',
              'update',
              'delete'
            )
          ),

          status TEXT NOT NULL DEFAULT 'pending',

          queued_at TEXT NOT NULL,

          FOREIGN KEY (memory_id)
            REFERENCES memories(id)
            ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS sync_metadata (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT
        );

        CREATE INDEX IF NOT EXISTS
          idx_memories_memory_date
        ON memories(memory_date);

        CREATE INDEX IF NOT EXISTS
          idx_memories_category
        ON memories(category);

        CREATE INDEX IF NOT EXISTS
          idx_memories_updated_at
        ON memories(updated_at);

        CREATE INDEX IF NOT EXISTS
          idx_memory_photos_memory_id
        ON memory_photos(memory_id);

        CREATE INDEX IF NOT EXISTS
          idx_sync_queue_status
        ON sync_queue(status);
      `);

      currentVersion = 1;
    }

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}
