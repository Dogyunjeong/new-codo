import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocsFromServer,
  orderBy,
  query,
  where,
  type Query,
  type QueryConstraint,
} from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { snapshotToEntity, snapshotsToEntities } from './mappers.mts';
import { getStoredPost } from './postLookups.mts';
import { toHashtag } from './searchText.mts';
import type { Journey, ProgressPost } from './types.mts';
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

interface VisiblePost {
  post: ProgressPost | null;
  hiddenUserIds: Set<string>;
}

/**
 * Null when the post no longer exists or its author is hidden by a block. Throws when it
 * is someone else's private one.
 */
export const loadVisiblePost = async (
  ctx: FirestoreContext,
  postId: string,
): Promise<VisiblePost> => {
  const [storedPost, hiddenUserIds] = await Promise.all([
    getStoredPost(ctx, postId),
    getHiddenUserIds(ctx),
  ]);
  const [post = null] = toVisiblePosts(storedPost ? [storedPost] : [], hiddenUserIds);

  return { post, hiddenUserIds };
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

interface VisibleJourneyPosts {
  /** Null when there is nothing to show of it. */
  journey: Journey | null;
  posts: ProgressPost[];
  hiddenUserIds: Set<string>;
}

/**
 * All steps of a journey, the last shared first. None when its owner is hidden by a
 * block. Throws for someone else's private journey.
 */
export const loadVisibleJourneyPosts = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<VisibleJourneyPosts> => {
  const [journeySnapshot, hiddenUserIds] = await Promise.all([
    getDoc(doc(ctx.db, 'journeys', journeyId)),
    getHiddenUserIds(ctx),
  ]);
  const journey = snapshotToEntity<Journey>(journeySnapshot);

  if (!journey || hiddenUserIds.has(journey.userId)) {
    return { journey: null, posts: [], hiddenUserIds };
  }

  const isOwnJourney = journey.userId === ctx.getCurrentUid();
  const privacyFilter = isOwnJourney ? where('userId', '==', journey.userId) : onlyPublicPosts;
  const posts = await fetchPosts(
    ctx,
    privacyFilter,
    where('journeyId', '==', journeyId),
    ...newestPostsFirst,
  );

  return { journey, posts: toVisiblePosts(posts, hiddenUserIds), hiddenUserIds };
};

export const fetchPostsByJourney = async (
  ctx: FirestoreContext,
  journeyId: string,
): Promise<ProgressPost[]> => {
  const { posts } = await loadVisibleJourneyPosts(ctx, journeyId);
  return posts;
};
