import { collection, collectionGroup, documentId, query, where } from 'firebase/firestore';
import { fetchDocumentsByIds } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';

interface OwnReactions {
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
}

/** Which of the posts the signed-in user liked and saved. */
export const getOwnReactions = async (
  ctx: FirestoreContext,
  postIds: string[],
): Promise<OwnReactions> => {
  const uid = ctx.getCurrentUid();

  if (!uid) {
    return { likedPostIds: new Set(), savedPostIds: new Set() };
  }

  const [likes, savedSteps] = await Promise.all([
    fetchDocumentsByIds(postIds, (postIdChunk) =>
      query(
        collectionGroup(ctx.db, 'likes'),
        where('userId', '==', uid),
        where('postId', 'in', postIdChunk),
      ),
    ),
    fetchDocumentsByIds(postIds, (postIdChunk) =>
      query(
        collection(ctx.db, 'users', uid, 'savedSteps'),
        where(documentId(), 'in', postIdChunk),
      ),
    ),
  ]);

  return {
    likedPostIds: new Set(likes.map((like) => like.data().postId as string)),
    savedPostIds: new Set(savedSteps.map((savedStep) => savedStep.id)),
  };
};
