import { collection, getDocsFromServer, query, where } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import type { ProgressPost, UserBlock } from './types.mts';

/**
 * Everyone the signed-in user must not see: the people they blocked and the
 * people who blocked them. Never holds the signed-in user.
 *
 * Throws when offline: the cache would answer that no one is hidden.
 */
export const getHiddenUserIds = async (ctx: FirestoreContext): Promise<Set<string>> => {
  const uid = ctx.getCurrentUid();

  if (!uid) {
    return new Set();
  }

  const blocks = collection(ctx.db, 'blocks');
  const [blocksByMe, blocksOfMe] = await Promise.all([
    getDocsFromServer(query(blocks, where('blockerId', '==', uid))),
    getDocsFromServer(query(blocks, where('blockedId', '==', uid))),
  ]);

  return new Set([
    ...blocksByMe.docs.map((block) => (block.data() as UserBlock).blockedId),
    ...blocksOfMe.docs.map((block) => (block.data() as UserBlock).blockerId),
  ]);
};

const withoutHiddenQuote = (post: ProgressPost, hiddenUserIds: Set<string>): ProgressPost => {
  const quotedAuthorId = post.inspiredBy?.authorId;

  if (!quotedAuthorId || !hiddenUserIds.has(quotedAuthorId)) {
    return post;
  }

  return { ...post, inspiredBy: undefined };
};

/** Leaves out the posts of hidden people, and their words quoted in posts of others. */
export const toVisiblePosts = (posts: ProgressPost[], hiddenUserIds: Set<string>): ProgressPost[] =>
  posts
    .filter((post) => !hiddenUserIds.has(post.userId))
    .map((post) => withoutHiddenQuote(post, hiddenUserIds));
