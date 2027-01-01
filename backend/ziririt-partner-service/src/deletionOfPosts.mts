import { FieldValue, type DocumentReference, type Query } from 'firebase-admin/firestore';
// By path: the index of that package loads the Firestore SDK for apps.
import { runFewAtOnce } from '../../../packages/shared-api-controllers/src/firestore/chunks.mts';
import type { RunTransaction } from './deletionGuard.mts';
import { deleteAll, PAGE_SIZE, updateAll, type Filter } from './deletionPages.mts';

/** Call it once the quoted posts are hidden, because nobody can quote them any more then. */
export const removeQuotes = (
  run: RunTransaction,
  posts: Query,
  quotingPosts: Filter,
): Promise<void> => updateAll(run, posts, quotingPosts, { inspiredBy: FieldValue.delete() });

/**
 * Deletes a hidden post with everything on it. Nobody can add to that any more, and nobody
 * could find it once the post is gone, so the post goes last.
 */
export const deleteHiddenPost = async (
  run: RunTransaction,
  postRef: DocumentReference,
): Promise<void> => {
  await deleteAll(run, postRef.collection('likes'));
  await deleteAll(run, postRef.collection('comments'));
  await run(async (transaction) => {
    transaction.delete(postRef);
  });
};

/** Any number of hidden posts, a few at a time. */
export const deleteHiddenPosts = async (run: RunTransaction, posts: Query): Promise<void> => {
  const { docs } = await posts.select().limit(PAGE_SIZE).get();

  await runFewAtOnce(docs, ({ ref }) => deleteHiddenPost(run, ref));

  if (docs.length === PAGE_SIZE) {
    await deleteHiddenPosts(run, posts);
  }
};
