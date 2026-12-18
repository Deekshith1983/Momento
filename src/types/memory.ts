export type MemoryCategory =
  | "Travel"
  | "Family"
  | "Milestone"
  | "Food"
  | "Other";

export type SyncStatus = "pending" | "synced" | "conflict";

export type Memory = {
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
  sync_status: SyncStatus;
};

export type CreateMemoryInput = {
  title: string;
  description: string;
  memory_date: string;
  category: MemoryCategory;

  latitude?: number | null;
  longitude?: number | null;
  location_name?: string | null;
};

export type UpdateMemoryInput = Partial<CreateMemoryInput>;

export type MemoryPhoto = {
  id: number;
  memory_id: string;
  file_path: string;
  thumbnail_path: string | null;
  sort_order: number;
  created_at: string;
  remote_id: string | null;
  deleted: number;
  sync_status: SyncStatus;
};

export type TimelineMemory = Memory & {
  cover_photo_path: string | null;
  cover_thumbnail_path: string | null;
  photo_count: number;
};

export type SyncOperation = "create" | "update" | "delete";

export type SyncQueueStatus = "pending" | "failed";

export type PendingSyncChange = {
  queue_id: number;
  memory_id: string;
  operation: SyncOperation;
  status: SyncQueueStatus;
  queued_at: string;
  error_message: string | null;
  memory: Memory;
};

export type SyncStats = {
  totalMemories: number;
  syncedMemories: number;
  pendingChanges: number;
  failedChanges: number;
  pendingPhotos: number;
};

export type SyncSummary = {
  pushedCount: number;
  pulledCount: number;
  conflictCount: number;
  failedCount: number;
  photosSyncedCount: number;
  lastSyncAt: string;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};
