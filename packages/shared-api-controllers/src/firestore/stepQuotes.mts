import { getUsersById } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import type { ProgressPost, StoredUser } from './types.mts';

/**
 * Leaves out the quotes of some authors. Old quotes do not name their author by id,
 * so nobody can tell whose they are and they stay.
 */
export const withoutQuotesOf = (
  posts: ProgressPost[],
  isAuthorLeftOut: (authorId: string) => boolean,
): ProgressPost[] =>
  posts.map((post) => {
    const quotedAuthorId = post.inspiredBy?.authorId;

    if (!quotedAuthorId || !isAuthorLeftOut(quotedAuthorId)) {
      return post;
    }

    return { ...post, inspiredBy: undefined };
  });

/**
 * The rules let people store anything as the author of a quote. One value that cannot
 * be a document id would fail the lookup, and with it the whole feed.
 */
const isPossibleUserId = (authorId: unknown): authorId is string =>
  typeof authorId === 'string' && /^[a-z0-9-]{1,128}$/i.test(authorId);

/** Everyone to look up before `withoutQuotesOfMissingUsers`. */
export const getQuotedUserIds = (posts: ProgressPost[]): string[] =>
  posts.map((post) => post.inspiredBy?.authorId).filter(isPossibleUserId);

/**
 * Leaves out quotes of people who deleted their account, and so are missing among the
 * users that were found. The deletion cannot find quotes in private steps of others,
 * and such a step can become public later.
 */
export const withoutQuotesOfMissingUsers = (
  posts: ProgressPost[],
  usersById: Map<string, StoredUser>,
): ProgressPost[] => withoutQuotesOf(posts, (authorId) => !usersById.has(authorId));

/** The same for posts whose users nobody looked up yet. */
export const withoutQuotesOfDeletedAccounts = async (
  ctx: FirestoreContext,
  posts: ProgressPost[],
): Promise<ProgressPost[]> =>
  withoutQuotesOfMissingUsers(posts, await getUsersById(ctx, getQuotedUserIds(posts)));
