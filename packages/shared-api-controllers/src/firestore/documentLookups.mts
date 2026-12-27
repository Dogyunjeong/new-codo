import { FirebaseError } from 'firebase/app';
import {
  collection,
  documentId,
  getDoc,
  getDocsFromServer,
  query,
  where,
  type DocumentReference,
} from 'firebase/firestore';
import { MAX_IN_FILTER_VALUES, splitIntoChunks } from './chunks.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import type { StoredUser, UserSummary } from './types.mts';
import { toUserSummary } from './userMappers.mts';

/** Whether the security rules refused a request. */
export const isPermissionDenied = (error: unknown): boolean =>
  error instanceof FirebaseError && error.code === 'permission-denied';

/**
 * Read a document that may have been deleted or made private since something
 * pointed to it. Both cases give null; every other error is thrown.
 */
export const getEntityIfReadable = async <T,>(ref: DocumentReference): Promise<T | null> => {
  try {
    return snapshotToEntity<T>(await getDoc(ref));
  } catch (error) {
    if (isPermissionDenied(error)) {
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
      getDocsFromServer(query(collection(ctx.db, 'users'), where(documentId(), 'in', userIdChunk))),
    ),
  );
  const users = userChunks.flatMap((snapshot) => snapshotsToEntities<StoredUser>(snapshot));

  return new Map(users.map((user) => [user.id, user]));
};

/** Users for a list, in the order of the ids. Leaves out those who deleted their account. */
export const getUserSummaries = async (
  ctx: FirestoreContext,
  userIds: string[],
): Promise<UserSummary[]> => {
  const usersById = await getUsersById(ctx, userIds);

  return userIds
    .map((userId) => usersById.get(userId))
    .filter((user): user is StoredUser => user !== undefined)
    .map(toUserSummary);
};
