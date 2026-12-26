import { FirebaseError } from 'firebase/app';
import {
  collection,
  documentId,
  getDoc,
  getDocs,
  query,
  where,
  type DocumentReference,
} from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import type { StoredUser } from './types.mts';

/**
 * Read a document that may have been deleted or made private since something
 * pointed to it. Both cases give null; every other error is thrown.
 */
export const getEntityIfReadable = async <T,>(ref: DocumentReference): Promise<T | null> => {
  try {
    return snapshotToEntity<T>(await getDoc(ref));
  } catch (error) {
    if (error instanceof FirebaseError && error.code === 'permission-denied') {
      return null;
    }

    throw error;
  }
};

/** Read many users with as few queries as possible, keyed by user id. */
export const getUsersById = async (
  ctx: FirestoreContext,
  userIds: string[],
): Promise<Map<string, StoredUser>> => {
  const uniqueUserIds = [...new Set(userIds)];
  const userChunks = await Promise.all(
    splitIntoChunks(uniqueUserIds, MAX_IN_FILTER_VALUES).map((userIdChunk) =>
      getDocs(query(collection(ctx.db, 'users'), where(documentId(), 'in', userIdChunk))),
    ),
  );
  const users = userChunks.flatMap((snapshot) => snapshotsToEntities<StoredUser>(snapshot));

  return new Map(users.map((user) => [user.id, user]));
};
