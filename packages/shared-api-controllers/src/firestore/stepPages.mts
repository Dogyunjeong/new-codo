import { startAfter, type QueryConstraint } from 'firebase/firestore';
import type { ProgressPost } from './types.mts';

const STEPS_PER_PAGE = 20;

/** One page plus one extra post, which tells whether a next page exists. */
export const POSTS_TO_LOAD_PER_PAGE = STEPS_PER_PAGE + 1;

interface PostPage {
  posts: ProgressPost[];
  nextCursor: string | null;
}

/** A cursor names the last post of a page: its time in milliseconds and its id. */
const toCursor = (post: ProgressPost): string => `${post.createdAt.getTime()}_${post.id}`;

/** Starts a query after the last page. Use after `newestPostsFirst`. */
export const afterCursor = (cursor?: string): QueryConstraint[] => {
  if (!cursor) {
    return [];
  }

  const separatorIndex = cursor.indexOf('_');
  const createdAt = new Date(Number(cursor.slice(0, separatorIndex)));
  const postId = cursor.slice(separatorIndex + 1);

  return [startAfter(createdAt, postId)];
};

/** Cut `POSTS_TO_LOAD_PER_PAGE` or more posts down to one page. */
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
