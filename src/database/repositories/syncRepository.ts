import * as Crypto from "expo-crypto";

import { getDatabase } from "../database";

import type {
  Memory,
  MemoryCategory,
  MemoryPhoto,
  PendingSyncChange,
  SyncOperation,
  SyncQueueStatus,
  SyncStats,
} from "../../types/memory";

type PendingJoinRow = {
  queue_id: number;
  memory_id: string;
  operation: SyncOperation;
  status: SyncQueueStatus;
  queued_at: string;
  error_message: string | null;
  title: string;
  description: string;
  memory_date: string;
  category: MemoryCategory;
  latitude: number | null;
  longitude: number | null;
  location_name: string | null;
  created_at: string;
  updated_at: string;
  deleted: number;
  sync_status: Memory["sync_status"];
};

export type RemoteMemoryPayload = {
  id: string;
  title: string;
  description: string;
  memory_date: string;
  category: MemoryCategory;
  latitude: number | null;
  longitude: number | null;
  location_name: string | null;
  created_at: string;
  updated_at: string;
  deleted: number;
};

// Read all pending and failed operations waiting in sync_queue.
export async function getPendingSyncChanges(): Promise<PendingSyncChange[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<PendingJoinRow>(
    `
      SELECT
        sq.id AS queue_id,
        sq.memory_id,
        sq.operation,
        sq.status,
        sq.queued_at,
        sq.error_message,
        m.title,
        m.description,
        m.memory_date,
        m.category,
        m.latitude,
        m.longitude,
        m.location_name,
        m.created_at,
        m.updated_at,
        m.deleted,
        m.sync_status
      FROM sync_queue sq
      INNER JOIN memories m ON m.id = sq.memory_id
      WHERE sq.status IN ('pending', 'failed')
      ORDER BY sq.queued_at ASC
    `,
  );

  return rows.map((row) => ({
    queue_id: row.queue_id,
    memory_id: row.memory_id,
    operation: row.operation,
    status: row.status,
    queued_at: row.queued_at,
    error_message: row.error_message,
    memory: {
      id: row.memory_id,
      title: row.title,
      description: row.description,
      memory_date: row.memory_date,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      location_name: row.location_name,
      created_at: row.created_at,
      updated_at: row.updated_at,
      deleted: Number(row.deleted),
      sync_status: row.sync_status,
    },
  }));
}

// Mark pushed memories as synced and remove them from sync_queue.
export async function markMemoriesSynced(memoryIds: string[]): Promise<void> {
  if (memoryIds.length === 0) {
    return;
  }

  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    for (const memoryId of memoryIds) {
      await db.runAsync(
        `
          UPDATE memories
          SET sync_status = 'synced'
          WHERE id = ?
        `,
        memoryId,
      );

      await db.runAsync(
        `
          DELETE FROM sync_queue
          WHERE memory_id = ?
        `,
        memoryId,
      );
    }
  });
}

// Mark a failed sync_queue item so it stays visible and can be retried.
export async function markSyncFailed(
  memoryId: string,
  errorMessage: string,
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `
      UPDATE sync_queue
      SET status = 'failed', error_message = ?
      WHERE memory_id = ?
    `,
    errorMessage,
    memoryId,
  );
}

// Apply a remote memory using Last-Write-Wins and pending-change protection.
export async function applyServerMemory(
  remote: RemoteMemoryPayload,
): Promise<"applied" | "skipped"> {
  const db = await getDatabase();

  const localMemory = await db.getFirstAsync<{ updated_at: string }>(
    "SELECT updated_at FROM memories WHERE id = ?",
    remote.id,
  );

  const pendingEntry = await db.getFirstAsync<{ id: number }>(
    "SELECT id FROM sync_queue WHERE memory_id = ?",
    remote.id,
  );

  // Protect pending local edits unless the server copy is strictly newer.
  if (pendingEntry && localMemory) {
    const localTime = Date.parse(localMemory.updated_at);
    const remoteTime = Date.parse(remote.updated_at);

    if (
      !Number.isNaN(localTime) &&
      !Number.isNaN(remoteTime) &&
      localTime >= remoteTime
    ) {
      return "skipped";
    }
  }

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `
        INSERT INTO memories (
          id,
          title,
          description,
          memory_date,
          category,
          latitude,
          longitude,
          location_name,
          created_at,
          updated_at,
          deleted,
          sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
        ON CONFLICT(id)
        DO UPDATE SET
          title = excluded.title,
          description = excluded.description,
          memory_date = excluded.memory_date,
          category = excluded.category,
          latitude = excluded.latitude,
          longitude = excluded.longitude,
          location_name = excluded.location_name,
          updated_at = excluded.updated_at,
          deleted = excluded.deleted,
          sync_status = 'synced'
      `,
      remote.id,
      remote.title,
      remote.description ?? "",
      remote.memory_date,
      remote.category,
      remote.latitude ?? null,
      remote.longitude ?? null,
      remote.location_name ?? null,
      remote.created_at,
      remote.updated_at,
      remote.deleted ? 1 : 0,
    );

    if (pendingEntry) {
      await db.runAsync(
        "DELETE FROM sync_queue WHERE memory_id = ?",
        remote.id,
      );
    }
  });

  return "applied";
}

export async function getSyncMetadata(key: string): Promise<string | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string | null }>(
    "SELECT value FROM sync_metadata WHERE key = ?",
    key,
  );

  return row?.value ?? null;
}

export async function setSyncMetadata(
  key: string,
  value: string,
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `
      INSERT INTO sync_metadata (key, value)
      VALUES (?, ?)
      ON CONFLICT(key)
      DO UPDATE SET value = excluded.value
    `,
    key,
    value,
  );
}

export async function deleteSyncMetadata(key: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM sync_metadata WHERE key = ?", key);
}

export async function getSyncStats(): Promise<SyncStats> {
  const db = await getDatabase();

  const memoryRow = await db.getFirstAsync<{
    total_memories: number;
    synced_memories: number;
  }>(`
    SELECT
      COUNT(*) AS total_memories,
      SUM(CASE WHEN sync_status = 'synced' THEN 1 ELSE 0 END) AS synced_memories
    FROM memories
    WHERE deleted = 0
  `);

  const queueRow = await db.getFirstAsync<{
    pending_changes: number;
    failed_changes: number;
  }>(`
    SELECT
      COUNT(*) AS pending_changes,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed_changes
    FROM sync_queue
  `);

  const photoRow = await db.getFirstAsync<{ pending_photos: number }>(`
    SELECT COUNT(*) AS pending_photos
    FROM memory_photos
    WHERE sync_status != 'synced' OR deleted = 1
  `);

  return {
    totalMemories: Number(memoryRow?.total_memories ?? 0),
    syncedMemories: Number(memoryRow?.synced_memories ?? 0),
    pendingChanges: Number(queueRow?.pending_changes ?? 0),
    failedChanges: Number(queueRow?.failed_changes ?? 0),
    pendingPhotos: Number(photoRow?.pending_photos ?? 0),
  };
}

// PHOTO SYNC HELPERS

export async function getPendingUploadPhotos(): Promise<MemoryPhoto[]> {
  const db = await getDatabase();

  return db.getAllAsync<MemoryPhoto>(`
    SELECT mp.*
    FROM memory_photos mp
    INNER JOIN memories m ON m.id = mp.memory_id
    WHERE mp.deleted = 0
      AND mp.sync_status != 'synced'
      AND m.deleted = 0
    ORDER BY mp.id ASC
  `);
}

export async function getPendingDeletePhotos(): Promise<MemoryPhoto[]> {
  const db = await getDatabase();

  return db.getAllAsync<MemoryPhoto>(`
    SELECT *
    FROM memory_photos
    WHERE deleted = 1
    ORDER BY id ASC
  `);
}

export async function ensurePhotoRemoteId(photo: MemoryPhoto): Promise<string> {
  if (photo.remote_id) {
    return photo.remote_id;
  }

  const db = await getDatabase();
  const remoteId = Crypto.randomUUID();

  await db.runAsync(
    "UPDATE memory_photos SET remote_id = ? WHERE id = ?",
    remoteId,
    photo.id,
  );

  return remoteId;
}

export async function markPhotoSynced(
  localId: number,
  remoteId: string,
): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `
      UPDATE memory_photos
      SET remote_id = ?, sync_status = 'synced'
      WHERE id = ?
    `,
    remoteId,
    localId,
  );
}

export async function deleteLocalPhotoRecord(localId: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync("DELETE FROM memory_photos WHERE id = ?", localId);
}

export async function getPhotoByRemoteId(
  remoteId: string,
): Promise<MemoryPhoto | null> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<MemoryPhoto>(
    "SELECT * FROM memory_photos WHERE remote_id = ?",
    remoteId,
  );

  return row ?? null;
}

export async function insertPulledPhoto(params: {
  memoryId: string;
  filePath: string;
  thumbnailPath?: string | null;
  sortOrder: number;
  createdAt: string;
  remoteId: string;
}): Promise<void> {
  const db = await getDatabase();

  await db.runAsync(
    `
      INSERT INTO memory_photos (
        memory_id,
        file_path,
        thumbnail_path,
        sort_order,
        created_at,
        remote_id,
        deleted,
        sync_status
      )
      VALUES (?, ?, ?, ?, ?, ?, 0, 'synced')
    `,
    params.memoryId,
    params.filePath,
    params.thumbnailPath ?? null,
    params.sortOrder,
    params.createdAt,
    params.remoteId,
  );
}
