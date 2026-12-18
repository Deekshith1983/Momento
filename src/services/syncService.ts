import { API_BASE_URL, apiRequest } from "./apiClient";
import { getAuthToken } from "./authTokenStorage";
import { checkNetworkConnection } from "./networkService";
import {
  createPhotoThumbnail,
  deletePermanentPhoto,
  downloadRemotePhoto,
  getPhotoFileName,
  readPhotoAsBase64,
} from "./photoStorage";

import {
  applyServerMemory,
  deleteLocalPhotoRecord,
  ensurePhotoRemoteId,
  getPendingDeletePhotos,
  getPendingSyncChanges,
  getPendingUploadPhotos,
  getPhotoByRemoteId,
  getSyncMetadata,
  insertPulledPhoto,
  markMemoriesSynced,
  markPhotoSynced,
  markSyncFailed,
  setSyncMetadata,
  type RemoteMemoryPayload,
} from "../database/repositories/syncRepository";

import type { SyncSummary } from "../types/memory";

const LAST_SYNC_AT_KEY = "last_sync_at";

type PushResponse = {
  success: boolean;
  syncedIds: string[];
  conflicts: RemoteMemoryPayload[];
  failed: { memoryId: string; message: string }[];
  serverTime: string;
};

type RemotePhotoPayload = {
  id: string;
  memory_id: string;
  file_name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
  deleted: number;
};

type PullResponse = {
  success: boolean;
  memories: RemoteMemoryPayload[];
  photos: RemotePhotoPayload[];
  serverTime: string;
};

// Reuse an active sync promise so multiple triggers do not run in parallel.
let activeSyncPromise: Promise<SyncSummary> | null = null;

async function syncPendingPhotos(): Promise<number> {
  let photosSyncedCount = 0;

  const photosToUpload = await getPendingUploadPhotos();

  for (const photo of photosToUpload) {
    const base64Data = await readPhotoAsBase64(photo.file_path);

    if (!base64Data) {
      continue;
    }

    const remoteId = await ensurePhotoRemoteId(photo);
    const fileName = getPhotoFileName(photo.file_path);

    await apiRequest("/photos/upload", {
      method: "POST",
      body: {
        id: remoteId,
        memory_id: photo.memory_id,
        file_name: fileName,
        sort_order: photo.sort_order,
        created_at: photo.created_at,
        data_base64: base64Data,
      },
    });

    await markPhotoSynced(photo.id, remoteId);
    photosSyncedCount += 1;
  }

  const photosToDelete = await getPendingDeletePhotos();

  for (const photo of photosToDelete) {
    if (photo.remote_id) {
      await apiRequest(`/photos/${encodeURIComponent(photo.remote_id)}`, {
        method: "DELETE",
      });
    }

    await deleteLocalPhotoRecord(photo.id);
    photosSyncedCount += 1;
  }

  return photosSyncedCount;
}

async function syncPulledPhotos(
  remotePhotos: RemotePhotoPayload[],
  token: string,
): Promise<number> {
  if (!API_BASE_URL || remotePhotos.length === 0) {
    return 0;
  }

  let photosSyncedCount = 0;

  for (const remotePhoto of remotePhotos) {
    const existingLocal = await getPhotoByRemoteId(remotePhoto.id);

    if (remotePhoto.deleted) {
      if (existingLocal) {
        deletePermanentPhoto(
          existingLocal.file_path,
          existingLocal.thumbnail_path,
        );
        await deleteLocalPhotoRecord(existingLocal.id);
        photosSyncedCount += 1;
      }
      continue;
    }

    if (existingLocal) {
      continue;
    }

    try {
      const downloadUrl = `${API_BASE_URL}/photos/${encodeURIComponent(remotePhoto.id)}/file`;

      const localUri = await downloadRemotePhoto(
        downloadUrl,
        token,
        remotePhoto.memory_id,
        remotePhoto.file_name,
      );

      const thumbnailPath = await createPhotoThumbnail(
        localUri,
        remotePhoto.memory_id,
      );

      await insertPulledPhoto({
        memoryId: remotePhoto.memory_id,
        filePath: localUri,
        thumbnailPath,
        sortOrder: remotePhoto.sort_order,
        createdAt: remotePhoto.created_at,
        remoteId: remotePhoto.id,
      });

      photosSyncedCount += 1;
    } catch (error) {
      console.log("Skipping photo download error:", error);
    }
  }

  return photosSyncedCount;
}

async function performSync(requireOnlineCheck: boolean): Promise<SyncSummary> {
  const token = await getAuthToken();

  if (!token) {
    throw new Error("Please log in to synchronize your memories.");
  }

  if (requireOnlineCheck) {
    const isOnline = await checkNetworkConnection();

    if (!isOnline) {
      throw new Error("You are offline. Changes are saved locally.");
    }
  }

  // 1. Read pending and failed changes from local sync_queue.
  const pendingChanges = await getPendingSyncChanges();

  let pushedCount = 0;
  let conflictCount = 0;
  let failedCount = 0;

  // 2. Push local changes to the backend if any exist.
  if (pendingChanges.length > 0) {
    const pushPayload = {
      changes: pendingChanges.map((item) => ({
        operation: item.operation,
        memory: item.memory,
      })),
    };

    try {
      const pushResult = await apiRequest<PushResponse>("/sync/push", {
        method: "POST",
        body: pushPayload,
      });

      // 3 & 4. Mark successful changes as synced and clear them from sync_queue.
      await markMemoriesSynced(pushResult.syncedIds);
      pushedCount = pushResult.syncedIds.length;

      // Apply server-wins conflicts returned by Last-Write-Wins resolution.
      for (const serverConflictMemory of pushResult.conflicts) {
        await applyServerMemory(serverConflictMemory);
        conflictCount += 1;
      }

      // Mark invalid/rejected operations as failed so they can be retried.
      for (const failedItem of pushResult.failed) {
        await markSyncFailed(failedItem.memoryId, failedItem.message);
        failedCount += 1;
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Push request failed.";

      for (const pendingItem of pendingChanges) {
        await markSyncFailed(pendingItem.memory_id, message);
      }

      throw error;
    }
  }

  // 5. Upload pending local photos and delete removed photos on the backend.
  let photosSyncedCount = await syncPendingPhotos();

  // 6. Pull remote changes since last_sync_at.
  const lastSyncAt = await getSyncMetadata(LAST_SYNC_AT_KEY);
  const pullQuery = lastSyncAt
    ? `/sync/pull?since=${encodeURIComponent(lastSyncAt)}`
    : "/sync/pull";

  const pullResult = await apiRequest<PullResponse>(pullQuery, {
    method: "GET",
  });

  // 7. Apply remote changes locally while protecting pending local changes.
  let pulledCount = 0;

  for (const remoteMemory of pullResult.memories) {
    const status = await applyServerMemory(remoteMemory);

    if (status === "applied") {
      pulledCount += 1;
    } else {
      conflictCount += 1;
    }
  }

  photosSyncedCount += await syncPulledPhotos(pullResult.photos ?? [], token);

  // 8. Save the server timestamp as the new last_sync_at watermark.
  const completedAt = pullResult.serverTime || new Date().toISOString();
  await setSyncMetadata(LAST_SYNC_AT_KEY, completedAt);

  return {
    pushedCount,
    pulledCount,
    conflictCount,
    failedCount,
    photosSyncedCount,
    lastSyncAt: completedAt,
  };
}

export async function synchronizeMemories(options?: {
  manual?: boolean;
}): Promise<SyncSummary> {
  if (!activeSyncPromise) {
    const requireOnlineCheck = !options?.manual;
    activeSyncPromise = performSync(requireOnlineCheck).finally(() => {
      activeSyncPromise = null;
    });
  }

  return activeSyncPromise;
}

export async function getLastSyncTime(): Promise<string | null> {
  return getSyncMetadata(LAST_SYNC_AT_KEY);
}
