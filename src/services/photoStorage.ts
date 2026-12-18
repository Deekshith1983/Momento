import { Directory, File, Paths } from "expo-file-system";
import * as Crypto from "expo-crypto";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

const PHOTO_ROOT = new Directory(Paths.document, "memory-map", "photos");

export type SavedPhotoResult = {
  filePath: string;
  thumbnailPath: string | null;
};

// Generate a small 320px JPEG thumbnail to keep FlashList scrolling smooth.
export async function createPhotoThumbnail(
  sourceUri: string,
  memoryId: string,
): Promise<string | null> {
  try {
    const memoryDirectory = new Directory(PHOTO_ROOT, memoryId);
    memoryDirectory.create({
      idempotent: true,
      intermediates: true,
    });

    const imageRef = await ImageManipulator.manipulate(sourceUri, {
      maxWidth: 320,
    })
      .resize({ width: 320 })
      .renderAsync();

    const result = await imageRef.saveAsync({
      compress: 0.72,
      format: SaveFormat.JPEG,
    });

    const tempThumbFile = new File(result.uri);
    const permanentThumb = new File(
      memoryDirectory,
      `thumb_${Crypto.randomUUID()}.jpg`,
    );

    await tempThumbFile.copy(permanentThumb);

    if (tempThumbFile.exists) {
      tempThumbFile.delete();
    }

    return permanentThumb.uri;
  } catch (error) {
    console.log("Unable to create thumbnail:", error);
    return null;
  }
}

export async function savePhotoPermanently(
  temporaryUri: string,
  memoryId: string,
  originalFileName?: string | null,
): Promise<SavedPhotoResult> {
  // Create a separate folder for each memory.
  const memoryDirectory = new Directory(PHOTO_ROOT, memoryId);

  memoryDirectory.create({
    idempotent: true,
    intermediates: true,
  });

  const sourceFile = new File(temporaryUri);

  // Keep the original extension where possible.
  const extensionFromName = originalFileName?.match(/\.[a-zA-Z0-9]+$/)?.[0];

  const extension = sourceFile.extension || extensionFromName || ".jpg";

  const safeExtension = extension.replace(/[^a-zA-Z0-9.]/g, "");

  const fileName = `${Crypto.randomUUID()}${safeExtension}`;

  const destinationFile = new File(memoryDirectory, fileName);

  await sourceFile.copy(destinationFile);

  const thumbnailPath = await createPhotoThumbnail(
    destinationFile.uri,
    memoryId,
  );

  return {
    filePath: destinationFile.uri,
    thumbnailPath,
  };
}

export function deletePermanentPhoto(
  filePath: string,
  thumbnailPath?: string | null,
): void {
  try {
    const file = new File(filePath);

    if (file.exists) {
      file.delete();
    }

    if (thumbnailPath) {
      const thumbFile = new File(thumbnailPath);
      if (thumbFile.exists) {
        thumbFile.delete();
      }
    }
  } catch (error) {
    console.log("Unable to delete photo file:", error);
  }
}

export function getPhotoFileName(filePath: string): string {
  const file = new File(filePath);
  return file.name || "photo.jpg";
}

export async function readPhotoAsBase64(filePath: string): Promise<string | null> {
  const file = new File(filePath);

  if (!file.exists) {
    return null;
  }

  return file.base64();
}

export async function downloadRemotePhoto(
  url: string,
  token: string,
  memoryId: string,
  fileName: string,
): Promise<string> {
  const memoryDirectory = new Directory(PHOTO_ROOT, memoryId);

  memoryDirectory.create({
    idempotent: true,
    intermediates: true,
  });

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_") || "photo.jpg";
  const destinationFile = new File(
    memoryDirectory,
    `${Crypto.randomUUID()}_${safeName}`,
  );

  const downloadedFile = await File.downloadFileAsync(url, destinationFile, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    idempotent: true,
  });

  return downloadedFile.uri;
}
