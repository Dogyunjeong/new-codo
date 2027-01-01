import {
  collection,
  documentId,
  getDocsFromServer,
  orderBy,
  query,
  where,
  type Query,
  type QueryConstraint,
} from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { toVisiblePosts } from './hiddenUsers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { toHashtag } from './searchText.mts';
import type { ProgressPost } from './types.mts';
import { fetchVisibleEntities } from './visibleEntities.mts';

/**
 * Security rules refuse a query that could return someone else's private post,
 * so each query must ask either for public posts or for the user's own.
 */
export const onlyPublicPosts = where('isPrivate', '==', false);

/**
 * Asks for the stored `id` and not for documentId(): there the rules look at every document
 * by itself, so one deleted or private post would make them refuse the whole query.
 */
export const withPostIds = (postIds: string[]): QueryConstraint => where('id', 'in', postIds);

/** The id settles the order of posts created in the same millisecond. */
export const newestPostsFirst = [orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc')];

/** The order of a journey, as in stepTime.mts. Leaves out old posts until the backfill has run. */
export const firstStepsFirst = [orderBy('happenedAt', 'asc'), orderBy('createdAt', 'asc')];

export const latestStepsFirst = [orderBy('happenedAt', 'desc'), orderBy('createdAt', 'desc')];

export const publicPostsWithHashtag = (hashtag: string): QueryConstraint[] => [
  onlyPublicPosts,
  where('hashtags', 'array-contains', toHashtag(hashtag)),
  ...newestPostsFirst,
];

export const postsQuery = (ctx: FirestoreContext, ...constraints: QueryConstraint[]): Query =>
  query(collection(ctx.db, 'posts'), ...constraints);

/**
 * From the server only, like every list here: without a connection the cache
 * would answer with an empty list instead of an error.
 */
export const fetchPosts = async (
  ctx: FirestoreContext,
  ...constraints: QueryConstraint[]
): Promise<ProgressPost[]> => {
  const snapshot = await getDocsFromServer(postsQuery(ctx, ...constraints));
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
    postsQuery(ctx, ...constraints),
    (post) => !hiddenUserIds.has(post.userId),
    wantedCount,
  );
  return toVisiblePosts(posts, hiddenUserIds);
};
