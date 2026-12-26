import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import type { Journey, ProgressPost } from './types.mts';

/**
 * Security rules refuse a query that could return someone else's private post,
 * so each query must ask either for public posts or for the user's own.
 */
export const onlyPublicPosts = where('isPrivate', '==', false);

/** The id settles the order of posts created in the same millisecond. */
export const newestPostsFirst = [orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc')];

export const fetchPosts = async (
  ctx: FirestoreContext,
  ...constraints: QueryConstraint[]
): Promise<ProgressPost[]> => {
  const snapshot = await getDocs(query(collection(ctx.db, 'posts'), ...constraints));
  return snapshotsToEntities<ProgressPost>(snapshot);
};

/** All steps of a user, newest first. Private ones only when it is the signed-in user. */
export const fetchPostsByUser = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<ProgressPost[]> => {
  const isOwnUser = userId === ctx.getCurrentUid();

  if (isOwnUser) {
    return fetchPosts(ctx, where('userId', '==', userId), ...newestPostsFirst);
  }

  return fetchPosts(ctx, onlyPublicPosts, where('userId', '==', userId), ...newestPostsFirst);
};

/** All steps of a journey, newest first. Throws for someone else's private journey. */
export const fetchPostsByJourney = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<ProgressPost[]> => {
  const journey = snapshotToEntity<Journey>(await getDoc(doc(ctx.db, 'journeys', journeyId)));

  if (!journey) {
    return [];
  }

  const isOwnJourney = journey.userId === ctx.getCurrentUid();

  if (isOwnJourney) {
    return fetchPosts(
      ctx,
      where('userId', '==', journey.userId),
      where('journeyId', '==', journeyId),
      ...newestPostsFirst,
    );
  }

  return fetchPosts(ctx, onlyPublicPosts, where('journeyId', '==', journeyId), ...newestPostsFirst);
};
