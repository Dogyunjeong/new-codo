import {
  collection,
  doc,
  getDocsFromServer,
  increment,
  orderBy,
  query,
  runTransaction,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getUsersById } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { getHiddenUserIds } from './hiddenUsers.mts';
import { snapshotsToEntities } from './mappers.mts';
import { toValidContent } from './stepContent.mts';
import { PostType, type Comment, type CommentDetails } from './types.mts';
import { toAuthorDetails } from './userMappers.mts';

/** Comments on a step, stored in posts/{postId}/comments/{commentId}. */
export class FirestoreCommentController extends FirestoreBaseController {
  /** Comments and replies, oldest first, without those of people hidden by a block. */
  public getComments = async (stepId: string): Promise<CommentDetails[]> => {
    const [snapshot, hiddenUserIds] = await Promise.all([
      getDocsFromServer(
        query(collection(this.ctx.db, 'posts', stepId, 'comments'), orderBy('createdAt', 'asc')),
      ),
      getHiddenUserIds(this.ctx),
    ]);
    const visibleComments = snapshotsToEntities<Comment>(snapshot).filter(
      (comment) => !hiddenUserIds.has(comment.userId),
    );
    return this.buildCommentDetails(visibleComments);
  };

  public addComment = async (
    stepId: string,
    content: string,
    parentCommentId?: string,
  ): Promise<CommentDetails> => {
    const uid = requireUid(this.ctx);
    const validContent = toValidContent(content);

    if (!validContent) {
      throw new Error('Comment is empty');
    }

    const postRef = doc(this.ctx.db, 'posts', stepId);
    const commentRef = doc(collection(postRef, 'comments'));
    const now = new Date();
    const comment: Comment = {
      id: commentRef.id,
      userId: uid,
      postId: stepId,
      postType: PostType.PROGRESS_POST,
      content: validContent,
      mediaFiles: [],
      hashtags: [],
      parentCommentId,
      createdAt: now,
      updatedAt: now,
    };

    // Before saving: a failed author lookup must not report a saved comment as failed.
    const [commentDetails] = await this.buildCommentDetails([comment]);

    await runTransaction(this.ctx.db, async (transaction) => {
      const savedComment = await transaction.get(commentRef);

      // An earlier try was saved, but its answer got lost.
      if (savedComment.exists()) {
        return;
      }

      transaction.set(commentRef, comment);
      transaction.update(postRef, { commentsCount: increment(1) });
    });

    return commentDetails;
  };

  /** Deletes one comment. Replies to it stay, and stay counted. */
  public deleteComment = async (stepId: string, commentId: string): Promise<void> => {
    const postRef = doc(this.ctx.db, 'posts', stepId);
    const commentRef = doc(postRef, 'comments', commentId);

    await runTransaction(this.ctx.db, async (transaction) => {
      const [comment, post] = await Promise.all([
        transaction.get(commentRef),
        transaction.get(postRef),
      ]);

      if (!comment.exists()) {
        return;
      }

      transaction.delete(commentRef);
      transaction.update(postRef, { commentsCount: lowerCount(post, 'commentsCount') });
    });
  };

  private buildCommentDetails = async (comments: Comment[]): Promise<CommentDetails[]> => {
    const currentUid = this.ctx.getCurrentUid();
    const authorsById = await getUsersById(
      this.ctx,
      comments.map((comment) => comment.userId),
    );

    return comments.map((comment) => ({
      id: comment.id,
      author: toAuthorDetails(comment.userId, authorsById.get(comment.userId)),
      content: comment.content,
      parentCommentId: comment.parentCommentId,
      createdAt: comment.createdAt,
      isMine: comment.userId === currentUid,
    }));
  };
}

export default FirestoreCommentController;
