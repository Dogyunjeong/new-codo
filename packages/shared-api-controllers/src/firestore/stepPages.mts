import { limit, startAfter, type QueryConstraint } from 'firebase/firestore';
import type { ProgressPost } from './types.mts';

export const STEPS_PER_PAGE = 20;

interface PostPage {
  posts: ProgressPost[];
  nextCursor: string | null;
}

/** A cursor names the last post of a page: its time in milliseconds and its id. */
const toCursor = (post: ProgressPost): string => `${post.createdAt.getTime()}_${post.id}`;

/**
 * Constraints that load one page plus one extra post, which tells whether a
 * next page exists. Use after `newestPostsFirst`.
 */
export const pageConstraints = (cursor?: string): QueryConstraint[] => {
  const pageLimit = limit(STEPS_PER_PAGE + 1);

  if (!cursor) {
    return [pageLimit];
  }

  const separatorIndex = cursor.indexOf('_');
  const createdAt = new Date(Number(cursor.slice(0, separatorIndex)));
  const postId = cursor.slice(separatorIndex + 1);

  return [startAfter(createdAt, postId), pageLimit];
};

/** Cut posts loaded with `pageConstraints` down to one page. */
export const toPostPage = (posts: ProgressPost[]): PostPage => {
  const pagePosts = posts.slice(0, STEPS_PER_PAGE);

  if (posts.length <= STEPS_PER_PAGE) {
    return { posts: pagePosts, nextCursor: null };
  }

  return { posts: pagePosts, nextCursor: toCursor(pagePosts[pagePosts.length - 1]) };
};

/** Same order as `newestPostsFirst`, for posts merged from several queries. */
export const compareNewestFirst = (postA: ProgressPost, postB: ProgressPost): number => {
  const timeDifference = postB.createdAt.getTime() - postA.createdAt.getTime();

  if (timeDifference !== 0) {
    return timeDifference;
  }

  if (postA.id < postB.id) {
    return 1;
  }

  return -1;
};
