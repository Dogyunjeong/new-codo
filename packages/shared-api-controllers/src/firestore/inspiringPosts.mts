import { doc, getDoc } from 'firebase/firestore';
import { getEntityIfReadable } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { snapshotToEntity } from './mappers.mts';
import { toInspirationExcerpt } from '../inspirationExcerpt.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import type { ProgressPost, StoredUser } from './types.mts';

export interface InspiringPost {
  post: ProgressPost;
  author: StoredUser;
}

/** The post a step was inspired by. Throws when the user cannot see it any more. */
export const loadInspiringPost = async (
  ctx: FirestoreContext,
  postId: string | undefined,
): Promise<InspiringPost | null> => {
  if (!postId) {
    return null;
  }

  const [post, hiddenUserIds] = await Promise.all([
    getEntityIfReadable<ProgressPost>(doc(ctx.db, 'posts', postId)),
    getHiddenUserIds(ctx),
  ]);

  if (!post || hiddenUserIds.has(post.userId)) {
    throw new StepInspirationError('missing');
  }

  const author = snapshotToEntity<StoredUser>(await getDoc(doc(ctx.db, 'users', post.userId)));

  // Whoever deletes their account takes their steps with them.
  if (!author) {
    throw new StepInspirationError('missing');
  }

  return { post, author };
};

/** What a step keeps of the post that inspired it: its id, and a quote of its words. */
export const toInspirationFields = (
  inspiringPost: InspiringPost | null,
): Pick<ProgressPost, 'inspiredFromPostId' | 'inspiredBy'> => {
  if (!inspiringPost) {
    return {};
  }

  const { post, author } = inspiringPost;

  return {
    inspiredFromPostId: post.id,
    inspiredBy: {
      stepId: post.id,
      authorId: author.id,
      authorUsername: author.username ?? '',
      authorAvatarUrl: author.avatarUrl,
      excerpt: toInspirationExcerpt(post.content),
    },
  };
};
