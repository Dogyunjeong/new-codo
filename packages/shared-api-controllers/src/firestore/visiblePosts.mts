import { where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { getStoredJourney } from './journeyLookups.mts';
import { getStoredPost } from './postLookups.mts';
import { fetchPosts, newestPostsFirst, onlyPublicPosts } from './postQueries.mts';
import type { Journey, ProgressPost } from './types.mts';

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
  const [journey, hiddenUserIds] = await Promise.all([
    getStoredJourney(ctx, journeyId),
    getHiddenUserIds(ctx),
  ]);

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
