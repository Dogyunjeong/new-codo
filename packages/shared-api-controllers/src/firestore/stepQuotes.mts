import { isPossibleDocumentId } from './documentIds.mts';
import type { ProgressPost, StepInspiration, StoredUser } from './types.mts';

const leaveOutQuotes = (
  posts: ProgressPost[],
  isLeftOut: (quote: StepInspiration) => boolean,
): ProgressPost[] =>
  posts.map((post) => {
    if (!post.inspiredBy || !isLeftOut(post.inspiredBy)) {
      return post;
    }

    return { ...post, inspiredBy: undefined };
  });

/**
 * Leaves out the quotes of some authors. Old quotes do not name their author by id,
 * so nobody can tell whose they are and they stay.
 */
export const withoutQuotesOf = (
  posts: ProgressPost[],
  isAuthorLeftOut: (authorId: string) => boolean,
): ProgressPost[] =>
  leaveOutQuotes(posts, ({ authorId }) => {
    if (!authorId) {
      return false;
    }

    return isAuthorLeftOut(authorId);
  });

/** Everyone to look up before `withoutQuotesOfMissingUsers`. */
export const getQuotedUserIds = (posts: ProgressPost[]): string[] =>
  posts.map((post) => post.inspiredBy?.authorId).filter(isPossibleDocumentId);

/**
 * Leaves out quotes of people who deleted their account, and so are missing among the
 * users that were found. The deletion cannot find quotes in private steps of others,
 * and such a step can become public later.
 */
export const withoutQuotesOfMissingUsers = (
  posts: ProgressPost[],
  usersById: Map<string, StoredUser>,
): ProgressPost[] => withoutQuotesOf(posts, (authorId) => !usersById.has(authorId));

/**
 * Leaves out quotes of steps that the reader cannot read, because they are private or deleted.
 * When a step becomes private, its author can take its words only out of public steps of other
 * people, so private ones still hold them.
 */
export const withoutQuotesOfUnreadablePosts = (
  posts: ProgressPost[],
  isReadable: (postId: string) => boolean,
): ProgressPost[] => leaveOutQuotes(posts, ({ stepId }) => !isReadable(stepId));
