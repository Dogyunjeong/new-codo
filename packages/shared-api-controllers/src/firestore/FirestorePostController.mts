import { doc, getDoc } from 'firebase/firestore';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { removePostFromJourney } from './journeyPostRemoval.mts';
import { snapshotToEntity } from './mappers.mts';
import { commitWrites } from './onlineWrites.mts';
import { fetchOwnInspiredPosts, fetchSavedPosts } from './ownPostQueries.mts';
import { createPostId, getPostFromServer, getStoredPost } from './postLookups.mts';
import { getPhotosNotInPost } from './postPhotos.mts';
import { fetchPostsByJourney, fetchPostsByUser } from './postQueries.mts';
import { savePost } from './postSaving.mts';
import { normalizeHashtags } from './searchText.mts';
import { toValidContent } from './stepContent.mts';
import { buildStepDetails, toStepDetails } from './stepDetails.mts';
import { withoutQuotesOfDeletedAccounts } from './stepQuotes.mts';
import type {
  CreateStepRequest,
  FileTypes,
  ProgressPost,
  StepDetails,
  StoredUser,
  UpdateProgressPostRequest,
} from './types.mts';

/**
 * Steps, stored in posts/{postId}. Each post copies its journey's title,
 * category and privacy, so it can be filtered and protected on its own.
 */
export class FirestorePostController extends FirestoreBaseController {
  // ----- Reading steps -----

  /**
   * Null when the step no longer exists or its author is hidden by a block.
   * Throws when it is someone else's private step.
   */
  public getStep = async (stepId: string): Promise<StepDetails | null> => {
    const post = await this.getVisiblePost(stepId);

    if (!post) {
      return null;
    }

    const [step] = await buildStepDetails(this.ctx, [post]);
    return step;
  };

  public getStepsByUser = async (userId: string): Promise<StepDetails[]> =>
    buildStepDetails(this.ctx, await fetchPostsByUser(this.ctx, userId));

  public getStepsByJourney = async (journeyId: string): Promise<StepDetails[]> =>
    buildStepDetails(this.ctx, await fetchPostsByJourney(this.ctx, journeyId));

  /**
   * Last saved first. Leaves out steps that were since deleted or made private,
   * and those of people hidden by a block.
   */
  public getSavedSteps = async (): Promise<StepDetails[]> =>
    buildStepDetails(this.ctx, await fetchSavedPosts(this.ctx));

  /** The signed-in user's own steps that were inspired by another step, newest first. */
  public getRelatedSteps = async (): Promise<StepDetails[]> =>
    buildStepDetails(this.ctx, await fetchOwnInspiredPosts(this.ctx));

  // ----- Changing steps -----

  /** An id for a step that is not saved yet. Works without a connection. */
  public createStepId = (): string => createPostId(this.ctx);

  /**
   * With the id of a step that is already saved, because the answer to an earlier
   * try got lost, this updates that step to the request.
   *
   * Everything the result needs is read before or while saving. A read that
   * failed afterwards would report a saved step as failed, and the app would
   * then offer to share it again.
   *
   * Throws a StepInspirationError when the inspiring step cannot be quoted.
   */
  public createStep = async (request: CreateStepRequest): Promise<StepDetails> => {
    const author = snapshotToEntity<StoredUser>(
      await getDoc(doc(this.ctx.db, 'users', requireUid(this.ctx))),
    );
    const { post, journey } = await savePost(this.ctx, request);

    return toStepDetails(post, {
      author: author ?? undefined,
      journey,
      isLikedByMe: false,
      isSavedByMe: false,
    });
  };

  /**
   * Which uploaded photos the saved step does not show; all of them when it was
   * never saved. Throws when the server cannot be asked.
   */
  public getPhotosNotInStep = async (
    stepId: string,
    photos: FileTypes.UploadedMediaFile[],
  ): Promise<FileTypes.UploadedMediaFile[]> => {
    const savedPost = await getPostFromServer(this.ctx, stepId);
    return getPhotosNotInPost(photos, savedPost);
  };

  public deleteStep = async (stepId: string): Promise<void> =>
    removePostFromJourney(this.ctx, stepId);

  // ----- Stored posts, used by the old screens -----

  /** Null when the post no longer exists or its author is hidden by a block. */
  public getPost = async (postId: string): Promise<{ post: ProgressPost | null }> => {
    const visiblePost = await this.getVisiblePost(postId);

    if (!visiblePost) {
      return { post: null };
    }

    const [post] = await withoutQuotesOfDeletedAccounts(this.ctx, [visiblePost]);
    return { post };
  };

  public getUserPosts = async (userId: string): Promise<ProgressPost[]> =>
    withoutQuotesOfDeletedAccounts(this.ctx, await fetchPostsByUser(this.ctx, userId));

  public createPost = async (request: CreateStepRequest): Promise<{ post: ProgressPost }> => {
    const { post } = await savePost(this.ctx, request);
    return { post };
  };

  public updatePost = async (
    postId: string,
    changes: UpdateProgressPostRequest,
  ): Promise<{ post: ProgressPost | null }> => {
    await commitWrites(this.ctx, (transaction) => {
      transaction.update(doc(this.ctx.db, 'posts', postId), {
        content: changes.content === undefined ? undefined : toValidContent(changes.content),
        hashtags: changes.hashtags && normalizeHashtags(changes.hashtags),
        isMilestone: changes.isMilestone,
        mediaFiles: changes.mediaFiles,
        updatedAt: new Date(),
      });
    });
    return this.getPost(postId);
  };

  /** Null when the post no longer exists or its author is hidden by a block. */
  private getVisiblePost = async (postId: string): Promise<ProgressPost | null> => {
    const [storedPost, hiddenUserIds] = await Promise.all([
      getStoredPost(this.ctx, postId),
      getHiddenUserIds(this.ctx),
    ]);
    const [visiblePost = null] = toVisiblePosts(storedPost ? [storedPost] : [], hiddenUserIds);
    return visiblePost;
  };
}

export default FirestorePostController;
