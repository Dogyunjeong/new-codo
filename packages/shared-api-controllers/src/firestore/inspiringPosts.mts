import { doc, getDoc } from 'firebase/firestore';
import { getEntityIfReadable } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { snapshotToEntity } from './mappers.mts';
import { toInspirationExcerpt } from './stepContent.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import type { ProgressPost, StepInspiration, StoredUser } from './types.mts';

/** The post a step was inspired by. Throws when the user cannot see it any more. */
export const getInspiringPost = async (
  ctx: FirestoreContext,
  postId: string | undefined,
): Promise<ProgressPost | null> => {
  if (!postId) {
    return null;
  }

  const [storedPost, hiddenUserIds] = await Promise.all([
    getEntityIfReadable<ProgressPost>(doc(ctx.db, 'posts', postId)),
    getHiddenUserIds(ctx),
  ]);

  if (!storedPost || hiddenUserIds.has(storedPost.userId)) {
    throw new StepInspirationError('missing');
  }

  return storedPost;
};

/** The quote a step keeps of the post that inspired it. */
export const toStepInspiration = async (
  ctx: FirestoreContext,
  inspiringPost: ProgressPost | null,
): Promise<StepInspiration | undefined> => {
  if (!inspiringPost) {
    return undefined;
  }

  const author = snapshotToEntity<StoredUser>(
    await getDoc(doc(ctx.db, 'users', inspiringPost.userId)),
  );

  // Whoever deletes their account takes their steps with them.
  if (!author) {
    throw new StepInspirationError('missing');
  }

  return {
    stepId: inspiringPost.id,
    authorId: inspiringPost.userId,
    authorUsername: author.username ?? '',
    authorAvatarUrl: author.avatarUrl,
    excerpt: toInspirationExcerpt(inspiringPost.content),
  };
};
