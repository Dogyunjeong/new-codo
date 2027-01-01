import { deleteObject, ref as storageRef } from 'firebase/storage';
import { runInSequence } from './chunks.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import type { FileTypes } from './types.mts';

/**
 * Delete photo files that nothing links to any more. A file that fails to
 * delete is left behind, because the user's own action has already finished.
 *
 * One at a time: the storage emulator can hang on requests that arrive together.
 */
export const deleteStoredPhotos = async (
  ctx: FirestoreContext,
  photos: FileTypes.UploadedMediaFile[],
): Promise<void> => {
  const storageKeys = photos
    .map((photo) => photo.uploadedGCSKey)
    .filter((storageKey): storageKey is string => Boolean(storageKey));

  await runInSequence(storageKeys, async (storageKey) => {
    await deleteObject(storageRef(ctx.storage, storageKey)).catch(() => undefined);
  });
};
