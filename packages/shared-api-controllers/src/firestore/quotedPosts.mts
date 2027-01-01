import { doc } from 'firebase/firestore';
import { isPossibleDocumentId } from './documentIds.mts';
import { fetchDocumentsByIds, getEntityIfReadable } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { onlyPublicPosts, postsQuery, withPostIds } from './postQueries.mts';
import type { ProgressPost } from './types.mts';

const getQuotedPostIds = (posts: ProgressPost[]): string[] => [
  ...new Set(posts.map((post) => post.inspiredBy?.stepId).filter(isPossibleDocumentId)),
];

const findPublicPostIds = async (
  ctx: FirestoreContext,
  postIds: string[],
): Promise<Set<string>> => {
  const publicPosts = await fetchDocumentsByIds(postIds, (postIdChunk) =>
    postsQuery(ctx, onlyPublicPosts, withPostIds(postIdChunk)),
  );
  return new Set(publicPosts.map(({ id }) => id));
};

/**
 * The quoted posts that the reader can read: public ones, and private ones of their own. A
 * deleted one is not among them, because nobody can tell any more whether it was private.
 */
export const getReadableQuotedPostIds = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<Set<string>> => {
  const postIds = getQuotedPostIds(posts);
  // Nearly all of them are public, and one request finds many of those. The rules refuse
  // a query for private ones, so the rest takes one request each.
  const publicPostIds = await findPublicPostIds(ctx, postIds);
  const otherPosts = await Promise.all(
    postIds
      .filter((postId) => !publicPostIds.has(postId))
      .map((postId) => getEntityIfReadable<ProgressPost>(doc(ctx.db, 'posts', postId))),
  );
  const ownPosts = otherPosts.filter((post): post is ProgressPost => post !== null);

  return new Set([...publicPostIds, ...ownPosts.map(({ id }) => id)]);
};

/**
 * The ids of those posts that quote a private or deleted one, once all of them open together.
 * Their quote has to go in the same write, or everyone could read the private words.
 */
export const findPostsWithPrivateQuote = async (
  ctx: FirestoreContext,
  openingPosts: ProgressPost[],
): Promise<Set<string>> => {
  const publicPostIds = await findPublicPostIds(ctx, getQuotedPostIds(openingPosts));
  const publicPostIdsAfterwards = new Set([...publicPostIds, ...openingPosts.map(({ id }) => id)]);
  const postsWithPrivateQuote = openingPosts.filter(
    ({ inspiredBy }) => inspiredBy && !publicPostIdsAfterwards.has(inspiredBy.stepId),
  );

  return new Set(postsWithPrivateQuote.map(({ id }) => id));
};
