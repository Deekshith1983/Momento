import * as Crypto from "expo-crypto";

import { getDatabase } from "../database";

import type {
  Memory,
  MemoryCategory,
  CreateMemoryInput,
  UpdateMemoryInput,
  MemoryPhoto,
  TimelineMemory,
} from "../../types/memory";

// Filters supported by the Timeline.
export type MemoryFilters = {
  categories?: MemoryCategory[];
  startDate?: string;
  endDate?: string;
  searchText?: string;
};

// Convert the database integer into a TypeScript number.
function normalizeMemory<T extends Memory>(row: T): T {
  return {
    ...row,
    deleted: Number(row.deleted),
  };
}

// Add or update one pending synchronization operation.
async function enqueueSync(
  memoryId: string,
  operation: "create" | "update" | "delete",
) {
  const db = await getDatabase();
  const queuedAt = new Date().toISOString();

  await db.runAsync(
    `
      INSERT INTO sync_queue (
        memory_id,
        operation,
        status,
        queued_at
      )
      VALUES (?, ?, 'pending', ?)

      ON CONFLICT(memory_id)
      DO UPDATE SET
        operation = CASE
          WHEN sync_queue.operation = 'create'
            AND excluded.operation = 'update'
          THEN 'create'
          ELSE excluded.operation
        END,
        status = 'pending',
        queued_at = excluded.queued_at
    `,
    memoryId,
    operation,
    queuedAt,
  );
}

// CREATE MEMORY
export async function createMemory(input: CreateMemoryInput): Promise<Memory> {
  const db = await getDatabase();
  const id = Crypto.randomUUID();
  const now = new Date().toISOString();

  const memory: Memory = {
    id,
    title: input.title.trim(),
    description: input.description.trim(),
    memory_date: input.memory_date,
    category: input.category,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    location_name: input.location_name ?? null,
    created_at: now,
    updated_at: now,
    deleted: 0,
    sync_status: "pending",
  };

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `
        INSERT INTO memories (
          id, title, description, memory_date, category,
          latitude, longitude, location_name,
          created_at, updated_at, deleted, sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      memory.id,
      memory.title,
      memory.description,
      memory.memory_date,
      memory.category,
      memory.latitude,
      memory.longitude,
      memory.location_name,
      memory.created_at,
      memory.updated_at,
      memory.deleted,
      memory.sync_status,
    );

    await enqueueSync(memory.id, "create");
  });

  return memory;
}

// GET ALL ACTIVE MEMORIES
export async function getAllMemories(): Promise<Memory[]> {
  const db = await getDatabase();

  const rows = await db.getAllAsync<Memory>(
    `
      SELECT *
      FROM memories
      WHERE deleted = 0
      ORDER BY memory_date DESC, created_at DESC
    `,
  );

  return rows.map(normalizeMemory);
}

// GET FILTERED AND SEARCHED MEMORIES WITH COVER PHOTO & PHOTO COUNT
export async function getTimelineMemoriesPage(
  limit: number,
  offset: number,
  filters?: MemoryFilters,
): Promise<TimelineMemory[]> {
  const db = await getDatabase();

  const conditions: string[] = ["m.deleted = 0"];
  const values: (string | number)[] = [];

  if (filters?.categories && filters.categories.length > 0) {
    const placeholders = filters.categories.map(() => "?").join(", ");

    conditions.push(`m.category IN (${placeholders})`);
    values.push(...filters.categories);
  }

  if (filters?.startDate) {
    conditions.push("m.memory_date >= ?");
    values.push(filters.startDate);
  }

  if (filters?.endDate) {
    conditions.push("m.memory_date <= ?");
    values.push(filters.endDate);
  }

  if (filters?.searchText?.trim()) {
    const searchPattern = `%${filters.searchText.trim()}%`;

    conditions.push(
      "(m.title LIKE ? COLLATE NOCASE OR m.description LIKE ? COLLATE NOCASE)",
    );

    values.push(searchPattern, searchPattern);
  }

  values.push(limit, offset);

  const rows = await db.getAllAsync<TimelineMemory>(
    `
      SELECT
        m.*,
        (
          SELECT mp.file_path
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
          ORDER BY mp.sort_order ASC, mp.id ASC
          LIMIT 1
        ) AS cover_photo_path,
        (
          SELECT mp.thumbnail_path
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
          ORDER BY mp.sort_order ASC, mp.id ASC
          LIMIT 1
        ) AS cover_thumbnail_path,
        (
          SELECT COUNT(*)
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
        ) AS photo_count
      FROM memories m
      WHERE ${conditions.join(" AND ")}
      ORDER BY m.memory_date DESC, m.created_at DESC
      LIMIT ? OFFSET ?
    `,
    ...values,
  );

  return rows.map((row) => ({
    ...normalizeMemory(row),
    photo_count: Number(row.photo_count ?? 0),
  }));
}

// GET LOCATED MEMORIES WITH COVER PHOTO FOR MAP SCREEN
export async function getLocatedMemoriesWithPhotos(
  filters?: MemoryFilters,
): Promise<TimelineMemory[]> {
  const db = await getDatabase();

  const conditions: string[] = [
    "m.deleted = 0",
    "m.latitude IS NOT NULL",
    "m.longitude IS NOT NULL",
  ];
  const values: (string | number)[] = [];

  if (filters?.categories && filters.categories.length > 0) {
    const placeholders = filters.categories.map(() => "?").join(", ");
    conditions.push(`m.category IN (${placeholders})`);
    values.push(...filters.categories);
  }

  if (filters?.searchText?.trim()) {
    const searchPattern = `%${filters.searchText.trim()}%`;
    conditions.push(
      "(m.title LIKE ? COLLATE NOCASE OR m.description LIKE ? COLLATE NOCASE OR COALESCE(m.location_name, '') LIKE ? COLLATE NOCASE)",
    );
    values.push(searchPattern, searchPattern, searchPattern);
  }

  const rows = await db.getAllAsync<TimelineMemory>(
    `
      SELECT
        m.*,
        (
          SELECT mp.file_path
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
          ORDER BY mp.sort_order ASC, mp.id ASC
          LIMIT 1
        ) AS cover_photo_path,
        (
          SELECT mp.thumbnail_path
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
          ORDER BY mp.sort_order ASC, mp.id ASC
          LIMIT 1
        ) AS cover_thumbnail_path,
        (
          SELECT COUNT(*)
          FROM memory_photos mp
          WHERE mp.memory_id = m.id AND mp.deleted = 0
        ) AS photo_count
      FROM memories m
      WHERE ${conditions.join(" AND ")}
      ORDER BY m.memory_date DESC, m.created_at DESC
    `,
    ...values,
  );

  return rows.map((row) => ({
    ...normalizeMemory(row),
    photo_count: Number(row.photo_count ?? 0),
  }));
}

// GET FILTERED AND SEARCHED MEMORIES WITH PAGINATION
export async function getMemoriesPage(
  limit: number,
  offset: number,
  filters?: MemoryFilters,
): Promise<Memory[]> {
  const db = await getDatabase();

  const conditions: string[] = ["deleted = 0"];
  const values: (string | number)[] = [];

  if (filters?.categories && filters.categories.length > 0) {
    const placeholders = filters.categories.map(() => "?").join(", ");

    conditions.push(`category IN (${placeholders})`);
    values.push(...filters.categories);
  }

  if (filters?.startDate) {
    conditions.push("memory_date >= ?");
    values.push(filters.startDate);
  }

  if (filters?.endDate) {
    conditions.push("memory_date <= ?");
    values.push(filters.endDate);
  }

  // Search both title and description.
  if (filters?.searchText?.trim()) {
    const searchPattern = `%${filters.searchText.trim()}%`;

    conditions.push(
      "(title LIKE ? COLLATE NOCASE OR description LIKE ? COLLATE NOCASE)",
    );

    values.push(searchPattern, searchPattern);
  }

  values.push(limit, offset);

  const rows = await db.getAllAsync<Memory>(
    `
      SELECT *
      FROM memories
      WHERE ${conditions.join(" AND ")}
      ORDER BY memory_date DESC, created_at DESC
      LIMIT ? OFFSET ?
    `,
    ...values,
  );

  return rows.map(normalizeMemory);
}

// GET MEMORY BY UUID
export async function getMemoryById(memoryId: string): Promise<Memory | null> {
  const db = await getDatabase();

  const row = await db.getFirstAsync<Memory>(
    `
      SELECT *
      FROM memories
      WHERE id = ? AND deleted = 0
    `,
    memoryId,
  );

  return row ? normalizeMemory(row) : null;
}

// UPDATE MEMORY
export async function updateMemory(
  memoryId: string,
  input: UpdateMemoryInput,
): Promise<Memory | null> {
  const db = await getDatabase();
  const existingMemory = await getMemoryById(memoryId);

  if (!existingMemory) {
    return null;
  }

  const updatedAt = new Date().toISOString();

  const allowedFields = [
    "title",
    "description",
    "memory_date",
    "category",
    "latitude",
    "longitude",
    "location_name",
  ] as const;

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      const value = input[field];

      updates.push(`${field} = ?`);

      values.push(
        field === "title" && typeof value === "string"
          ? value.trim()
          : (value ?? null),
      );
    }
  }

  if (updates.length === 0) {
    return existingMemory;
  }

  updates.push("updated_at = ?");
  updates.push("sync_status = 'pending'");

  values.push(updatedAt);
  values.push(memoryId);

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `
        UPDATE memories
        SET ${updates.join(", ")}
        WHERE id = ? AND deleted = 0
      `,
      values,
    );

    await enqueueSync(memoryId, "update");
  });

  return getMemoryById(memoryId);
}

// SOFT DELETE MEMORY
export async function deleteMemory(memoryId: string): Promise<boolean> {
  const db = await getDatabase();
  const existingMemory = await getMemoryById(memoryId);

  if (!existingMemory) {
    return false;
  }

  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `
        UPDATE memories
        SET
          deleted = 1,
          updated_at = ?,
          sync_status = 'pending'
        WHERE id = ?
      `,
      now,
      memoryId,
    );

    await enqueueSync(memoryId, "delete");
  });

  return true;
}

// BATCH SOFT DELETE MEMORIES (MULTI-SELECT)
export async function deleteMemoriesBatch(memoryIds: string[]): Promise<void> {
  if (memoryIds.length === 0) {
    return;
  }

  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const memoryId of memoryIds) {
      await db.runAsync(
        `
          UPDATE memories
          SET
            deleted = 1,
            updated_at = ?,
            sync_status = 'pending'
          WHERE id = ? AND deleted = 0
        `,
        now,
        memoryId,
      );

      await enqueueSync(memoryId, "delete");
    }
  });
}

// BATCH UPDATE MEMORY CATEGORY (MULTI-SELECT)
export async function updateMemoriesCategoryBatch(
  memoryIds: string[],
  category: MemoryCategory,
): Promise<void> {
  if (memoryIds.length === 0) {
    return;
  }

  const db = await getDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const memoryId of memoryIds) {
      await db.runAsync(
        `
          UPDATE memories
          SET
            category = ?,
            updated_at = ?,
            sync_status = 'pending'
          WHERE id = ? AND deleted = 0
        `,
        category,
        now,
        memoryId,
      );

      await enqueueSync(memoryId, "update");
    }
  });
}

// GET ALL PHOTOS FOR A MEMORY
export async function getMemoryPhotos(
  memoryId: string,
): Promise<MemoryPhoto[]> {
  const db = await getDatabase();

  return db.getAllAsync<MemoryPhoto>(
    `
      SELECT *
      FROM memory_photos
      WHERE memory_id = ? AND deleted = 0
      ORDER BY sort_order ASC, id ASC
    `,
    memoryId,
  );
}

// ADD PHOTO METADATA
export async function addMemoryPhoto(
  memoryId: string,
  filePath: string,
  sortOrder = 0,
  thumbnailPath: string | null = null,
): Promise<number> {
  const db = await getDatabase();
  const now = new Date().toISOString();
  const remoteId = Crypto.randomUUID();

  const result = await db.runAsync(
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
      VALUES (?, ?, ?, ?, ?, ?, 0, 'pending')
    `,
    memoryId,
    filePath,
    thumbnailPath,
    sortOrder,
    now,
    remoteId,
  );

  return result.lastInsertRowId;
}

// REMOVE ONE PHOTO RECORD
export async function removeMemoryPhoto(photoId: number): Promise<boolean> {
  const db = await getDatabase();

  const existingPhoto = await db.getFirstAsync<MemoryPhoto>(
    `
      SELECT *
      FROM memory_photos
      WHERE id = ?
    `,
    photoId,
  );

  if (!existingPhoto) {
    return false;
  }

  // If already synced with the backend, mark deleted so sync deletes it remotely too.
  if (existingPhoto.sync_status === "synced" && existingPhoto.remote_id) {
    const result = await db.runAsync(
      `
        UPDATE memory_photos
        SET deleted = 1, sync_status = 'pending'
        WHERE id = ?
      `,
      photoId,
    );

    return result.changes > 0;
  }

  const result = await db.runAsync(
    `
      DELETE FROM memory_photos
      WHERE id = ?
    `,
    photoId,
  );

  return result.changes > 0;
}
