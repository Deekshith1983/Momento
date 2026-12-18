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
  sort_order: number;
  created_at: string;
};

export type SyncOperation = "create" | "update" | "delete";
