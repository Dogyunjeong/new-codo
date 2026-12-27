import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocsFromServer,
  orderBy,
  query,
  where,
  type QueryConstraint,
} from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import { toHashtag } from './searchText.mts';
import type { Journey, ProgressPost } from './types.mts';
import { fetchVisibleEntities } from './visibleEntities.mts';

/**
 * Security rules refuse a query that could return someone else's private post,
 * so each query must ask either for public posts or for the user's own.
 */
export const onlyPublicPosts = where('isPrivate', '==', false);

/** The id settles the order of posts created in the same millisecond. */
export const newestPostsFirst = [orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc')];

export const publicPostsWithHashtag = (hashtag: string): QueryConstraint[] => [
  onlyPublicPosts,
  where('hashtags', 'array-contains', toHashtag(hashtag)),
  ...newestPostsFirst,
];

/**
 * From the server only, like every list here: without a connection the cache
 * would answer with an empty list instead of an error.
 */
export const fetchPosts = async (
  ctx: FirestoreContext,
  ...constraints: QueryConstraint[]
): Promise<ProgressPost[]> => {
  const snapshot = await getDocsFromServer(query(collection(ctx.db, 'posts'), ...constraints));
  return snapshotsToEntities<ProgressPost>(snapshot);
};

/** The first `wantedCount` posts that are not by hidden people. */
export const fetchVisiblePosts = async (
  ctx: FirestoreContext,
  hiddenUserIds: Set<string>,
  wantedCount: number,
  ...constraints: QueryConstraint[]
): Promise<ProgressPost[]> => {
  const posts = await fetchVisibleEntities<ProgressPost>(
    query(collection(ctx.db, 'posts'), ...constraints),
    (post) => !hiddenUserIds.has(post.userId),
    wantedCount,
  );
  return toVisiblePosts(posts, hiddenUserIds);
};

/**
 * All steps of a user, newest first. Private ones only when it is the signed-in
 * user, and none when the user is hidden by a block.
 */
export const fetchPostsByUser = async (
  ctx: FirestoreContext,
  userId: string,
): Promise<ProgressPost[]> => {
  const isOwnUser = userId === ctx.getCurrentUid();
  const privacyFilters = isOwnUser ? [] : [onlyPublicPosts];
  const [posts, hiddenUserIds] = await Promise.all([
    fetchPosts(ctx, ...privacyFilters, where('userId', '==', userId), ...newestPostsFirst),
    getHiddenUserIds(ctx),
  ]);

  return toVisiblePosts(posts, hiddenUserIds);
};

/**
 * All steps of a journey, newest first. None when its owner is hidden by a
 * block. Throws for someone else's private journey.
 */
export const fetchPostsByJourney = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<ProgressPost[]> => {
  const journey = snapshotToEntity<Journey>(await getDoc(doc(ctx.db, 'journeys', journeyId)));

  if (!journey) {
    return [];
  }

  const isOwnJourney = journey.userId === ctx.getCurrentUid();
  const privacyFilter = isOwnJourney ? where('userId', '==', journey.userId) : onlyPublicPosts;
  const [posts, hiddenUserIds] = await Promise.all([
    fetchPosts(ctx, privacyFilter, where('journeyId', '==', journeyId), ...newestPostsFirst),
    getHiddenUserIds(ctx),
  ]);

  return toVisiblePosts(posts, hiddenUserIds);
};
