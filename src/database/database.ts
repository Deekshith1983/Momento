import * as SQLite from "expo-sqlite";

import { migrateDatabase } from "./migrations/001_initial_schema";

const DATABASE_NAME = "memory-map.db";

let databaseInstance: SQLite.SQLiteDatabase | null = null;

// Reuse an ongoing initialization instead of opening multiple connections.
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (databaseInstance) {
    return databaseInstance;
  }

  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

      // WAL improves concurrent read/write behaviour.
      await db.execAsync("PRAGMA journal_mode = WAL");

      // Enable foreign key constraints on this connection.
      await db.execAsync("PRAGMA foreign_keys = ON");

      await migrateDatabase(db);

      databaseInstance = db;

      return db;
    })().catch((error) => {
      // Allow another attempt if initialization fails.
      databasePromise = null;
      throw error;
    });
  }

  return databasePromise;
}
