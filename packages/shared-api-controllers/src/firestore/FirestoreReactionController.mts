import { doc, increment, runTransaction } from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { commitWrites } from './onlineWrites.mts';
import { PostType } from './types.mts';

/**
 * What the signed-in user does with a step: like it or save it.
 *
 * Layout:
 *  - posts/{postId}/likes/{uid}
 *  - users/{uid}/savedSteps/{postId}
 */
export class FirestoreReactionController extends FirestoreBaseController {
  /** Safe to repeat: the count moves only when the like really changes. */
  public setStepLiked = async (stepId: string, isLiked: boolean): Promise<void> => {
    if (isLiked) {
      return this.likeStep(stepId);
    }

    return this.unlikeStep(stepId);
  };

  public setStepSaved = async (stepId: string, isSaved: boolean): Promise<void> => {
    const savedStepRef = doc(this.ctx.db, 'users', requireUid(this.ctx), 'savedSteps', stepId);

    if (isSaved) {
      return commitWrites(this.ctx, (transaction) => {
        transaction.set(savedStepRef, { stepId, createdAt: new Date() });
      });
    }

    return commitWrites(this.ctx, (transaction) => {
      transaction.delete(savedStepRef);
    });
  };

  private likeStep = async (stepId: string): Promise<void> => {
    const uid = requireUid(this.ctx);
    const postRef = doc(this.ctx.db, 'posts', stepId);
    const likeRef = doc(postRef, 'likes', uid);

    await runTransaction(this.ctx.db, async (transaction) => {
      const like = await transaction.get(likeRef);

      if (like.exists()) {
        return;
      }

      transaction.set(likeRef, {
        userId: uid,
        postId: stepId,
        postType: PostType.PROGRESS_POST,
        createdAt: new Date(),
      });
      transaction.update(postRef, { likesCount: increment(1) });
    });
  };

  private unlikeStep = async (stepId: string): Promise<void> => {
    const postRef = doc(this.ctx.db, 'posts', stepId);
    const likeRef = doc(postRef, 'likes', requireUid(this.ctx));

    await runTransaction(this.ctx.db, async (transaction) => {
      const [like, post] = await Promise.all([
        transaction.get(likeRef),
        transaction.get(postRef),
      ]);

      if (!like.exists()) {
        return;
      }

      transaction.delete(likeRef);
      transaction.update(postRef, { likesCount: lowerCount(post, 'likesCount') });
    });
  };
}

export default FirestoreReactionController;
