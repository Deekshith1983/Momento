import { Directory, File, Paths } from "expo-file-system";
import * as Crypto from "expo-crypto";

const PHOTO_ROOT = new Directory(Paths.document, "memory-map", "photos");

export async function savePhotoPermanently(
  temporaryUri: string,
  memoryId: string,
  originalFileName?: string | null,
): Promise<string> {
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

  return destinationFile.uri;
}

export function deletePermanentPhoto(filePath: string): void {
  const file = new File(filePath);

  if (file.exists) {
    file.delete();
  }
}
