import { getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getOwnReactions } from './ownReactions.mts';
import { getReadableQuotedPostIds } from './quotedPosts.mts';
import { getJourneysById, type LoadedJourneyData } from './stepJourneys.mts';
import { toStepDetails } from './stepMappers.mts';
import {
  getQuotedUserIds,
  withoutQuotesOfMissingUsers,
  withoutQuotesOfUnreadablePosts,
} from './stepQuotes.mts';
import type { ProgressPost, StepDetails } from './types.mts';

/**
 * Turn stored posts into the steps the app shows, in the same order. People (authors and
 * quoted ones), journeys, quoted posts, likes and saves are each looked up once for the
 * whole list, unless the caller has loaded them already.
 */
export const buildStepDetails = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
  loadedJourneyData: LoadedJourneyData = {},
): Promise<StepDetails[]> => {
  const userIds = [...posts.map(({ userId }) => userId), ...getQuotedUserIds(posts)];
  const [usersById, journeysById, readableQuotedPostIds, { likedPostIds, savedPostIds }] =
    await Promise.all([
      getUsersById(ctx, userIds),
      getJourneysById(ctx, posts, loadedJourneyData),
      getReadableQuotedPostIds(ctx, posts),
      getOwnReactions(
        ctx,
        posts.map(({ id }) => id),
      ),
    ]);
  const postsWithShownQuotes = withoutQuotesOfUnreadablePosts(
    withoutQuotesOfMissingUsers(posts, usersById),
    (postId) => readableQuotedPostIds.has(postId),
  );

  return postsWithShownQuotes.map((post) =>
    toStepDetails(post, {
      author: usersById.get(post.userId),
      quotedAuthor: usersById.get(post.inspiredBy?.authorId ?? ''),
      journey: journeysById.get(post.journeyId),
      isLikedByMe: likedPostIds.has(post.id),
      isSavedByMe: savedPostIds.has(post.id),
    }),
  );
};
