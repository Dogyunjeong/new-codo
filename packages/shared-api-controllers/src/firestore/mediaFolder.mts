import { FirebaseError } from 'firebase/app';
import {
  deleteObject,
  listAll,
  ref as storageRef,
  type FirebaseStorage,
  type StorageReference,
} from 'firebase/storage';
import { runInSequence } from './chunks.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';

/**
 * How long Storage starts new tries after a failed one. Firebase's own limits are
 * 10 minutes for uploads and 2 for the rest. A slow upload that runs is not cut off.
 */
const MAX_RETRY_TIME_IN_MS = 10_000;

export const limitStorageRetries = (storage: FirebaseStorage): void => {
  storage.maxUploadRetryTime = MAX_RETRY_TIME_IN_MS;
  storage.maxOperationRetryTime = MAX_RETRY_TIME_IN_MS;
};

/** The folder in Storage that holds every photo a user uploaded. */
export const getMediaFolderPath = (uid: string): string => `media/${uid}`;

const hasStorageCode = (error: unknown, code: string): boolean =>
  error instanceof FirebaseError && error.code === `storage/${code}`;

/** Asks before each file who is signed in, like every write in onlineWrites.mts. */
const deleteFile = async (ctx: FirestoreContext, file: StorageReference): Promise<void> => {
  requireUid(ctx);

  try {
    await deleteObject(file);
  } catch (error) {
    if (!hasStorageCode(error, 'object-not-found')) {
      throw error;
    }
  }
};

/** One request at a time, as in storedPhotos.mts. Returns whether there was any file. */
const deleteFolder = async (ctx: FirestoreContext, folder: StorageReference): Promise<boolean> => {
  const { items: files, prefixes: subfolders } = await listAll(folder);

  await runInSequence(files, (file) => deleteFile(ctx, file));
  await runInSequence(subfolders, async (subfolder) => {
    await deleteFolder(ctx, subfolder);
  });

  return files.length > 0 || subfolders.length > 0;
};

/**
 * Delete every file a user uploaded, also those no document links to. Returns
 * whether there was any, and throws when one could not be deleted.
 */
export const deleteMediaFolder = async (ctx: FirestoreContext, uid: string): Promise<boolean> => {
  try {
    return await deleteFolder(ctx, storageRef(ctx.storage, getMediaFolderPath(uid)));
  } catch (error) {
    // Storage has its own code for a lost connection. Callers know the one of Firestore.
    if (hasStorageCode(error, 'retry-limit-exceeded')) {
      throw new FirebaseError('unavailable', 'No connection to Storage');
    }

    throw error;
  }
};
