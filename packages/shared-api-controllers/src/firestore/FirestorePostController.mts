import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  increment,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getEntityIfReadable } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import {
  getRemainingJourneyPosts,
  isCoverFromPost,
  toJourneyWithoutPost,
} from './journeyWithoutPost.mts';
import { snapshotToEntity } from './mappers.mts';
import { commitWrites } from './onlineWrites.mts';
import { deleteCommentsAndLikes, deletePhotoFiles } from './postDeletion.mts';
import { fetchPosts, fetchPostsByJourney, fetchPostsByUser } from './postQueries.mts';
import { normalizeHashtags } from './searchText.mts';
import { toInspirationExcerpt, toValidContent, toValidLinkUrl } from './stepContent.mts';
import { buildStepDetails, getPhotoUrls, toStepDetails } from './stepDetails.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import { compareNewestFirst } from './stepPages.mts';
import { deleteStoredPhotos } from './storedPhotos.mts';
import type {
  CreateStepRequest,
  FileTypes,
  Journey,
  ProgressPost,
  StepDetails,
  StepInspiration,
  StoredUser,
  UpdateProgressPostRequest,
} from './types.mts';

const toPhotosNotInPost = (
  photos: FileTypes.UploadedMediaFile[],
  post: ProgressPost | null,
): FileTypes.UploadedMediaFile[] => {
  const usedStorageKeys = new Set(post?.mediaFiles?.map((photo) => photo.uploadedGCSKey));
  return photos.filter((photo) => !usedStorageKeys.has(photo.uploadedGCSKey));
};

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
    const { post } = await this.getPost(stepId);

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
  public getSavedSteps = async (): Promise<StepDetails[]> => {
    const uid = requireUid(this.ctx);
    const savedSteps = await getDocsFromServer(
      query(collection(this.ctx.db, 'users', uid, 'savedSteps'), orderBy('createdAt', 'desc')),
    );
    const [posts, hiddenUserIds] = await Promise.all([
      Promise.all(
        savedSteps.docs.map((savedStep) =>
          getEntityIfReadable<ProgressPost>(doc(this.ctx.db, 'posts', savedStep.id)),
        ),
      ),
      getHiddenUserIds(this.ctx),
    ]);
    const readablePosts = posts.filter((post): post is ProgressPost => post !== null);

    return buildStepDetails(this.ctx, toVisiblePosts(readablePosts, hiddenUserIds));
  };

  /** The signed-in user's own steps that were inspired by another step, newest first. */
  public getRelatedSteps = async (): Promise<StepDetails[]> => {
    const [posts, hiddenUserIds] = await Promise.all([
      fetchPosts(
        this.ctx,
        where('userId', '==', requireUid(this.ctx)),
        where('inspiredFromPostId', '>', ''),
      ),
      getHiddenUserIds(this.ctx),
    ]);
    const visiblePosts = toVisiblePosts(posts, hiddenUserIds);

    return buildStepDetails(this.ctx, visiblePosts.sort(compareNewestFirst));
  };

  // ----- Changing steps -----

  /** An id for a step that is not saved yet. Works without a connection. */
  public createStepId = (): string => doc(collection(this.ctx.db, 'posts')).id;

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
    const { post, journey } = await this.savePost(request);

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
    const savedPost = await this.getPostFromServer(stepId);
    return toPhotosNotInPost(photos, savedPost);
  };

  public deleteStep = async (stepId: string): Promise<void> => {
    const post = await this.getStoredPost(stepId);

    if (!post) {
      return;
    }

    const remainingPosts = await getRemainingJourneyPosts(this.ctx, post);
    await deleteCommentsAndLikes(this.ctx, stepId);

    const postRef = doc(this.ctx.db, 'posts', stepId);
    const userRef = doc(this.ctx.db, 'users', post.userId);
    // Old posts may have no journey; Firestore refuses an empty id, a missing one is fine.
    const journeyRef = doc(this.ctx.db, 'journeys', post.journeyId || 'none');

    await runTransaction(this.ctx.db, async (transaction) => {
      const [currentPost, user, journeySnapshot] = await Promise.all([
        transaction.get(postRef),
        transaction.get(userRef),
        transaction.get(journeyRef),
      ]);

      if (!currentPost.exists()) {
        return;
      }

      transaction.delete(postRef);
      transaction.update(userRef, { stepsCount: lowerCount(user, 'stepsCount') });

      if (!journeySnapshot.exists()) {
        return;
      }

      transaction.update(journeyRef, toJourneyWithoutPost(journeySnapshot, post, remainingPosts));
    });

    await deletePhotoFiles(this.ctx, [post]);
  };

  // ----- Stored posts, used by the old screens -----

  /** Null when the post no longer exists or its author is hidden by a block. */
  public getPost = async (postId: string): Promise<{ post: ProgressPost | null }> => {
    const [storedPost, hiddenUserIds] = await Promise.all([
      this.getStoredPost(postId),
      getHiddenUserIds(this.ctx),
    ]);
    const [post = null] = toVisiblePosts(storedPost ? [storedPost] : [], hiddenUserIds);
    return { post };
  };

  public getUserPosts = async (userId: string): Promise<ProgressPost[]> =>
    fetchPostsByUser(this.ctx, userId);

  public createPost = async (request: CreateStepRequest): Promise<{ post: ProgressPost }> => {
    const { post } = await this.savePost(request);
    return { post };
  };

  private savePost = async (
    request: CreateStepRequest,
  ): Promise<{ post: ProgressPost; journey: Journey }> => {
    const uid = requireUid(this.ctx);
    const content = toValidContent(request.content);

    if (!content && request.mediaFiles.length === 0) {
      throw new Error('Step is empty');
    }

    const linkUrl = toValidLinkUrl(request.linkUrl);
    const [inspiringPost, earlierPost] = await Promise.all([
      this.getInspiringPost(request.inspiredFromStepId),
      this.getEarlierPost(request.stepId),
    ]);
    const [inspiredBy, remainingPosts] = await Promise.all([
      this.toInspiration(inspiringPost),
      earlierPost && getRemainingJourneyPosts(this.ctx, earlierPost),
    ]);
    const isMoved = Boolean(earlierPost && earlierPost.journeyId !== request.journeyId);
    const postRef = doc(this.ctx.db, 'posts', request.stepId ?? this.createStepId());
    const journeyRef = doc(this.ctx.db, 'journeys', request.journeyId);
    const earlierJourneyRef = doc(this.ctx.db, 'journeys', earlierPost?.journeyId || 'none');

    const { replacedPost, ...saved } = await runTransaction(this.ctx.db, async (transaction) => {
      const [journeySnapshot, postSnapshot, earlierJourneySnapshot] = await Promise.all([
        transaction.get(journeyRef),
        transaction.get(postRef),
        isMoved ? transaction.get(earlierJourneyRef) : null,
      ]);
      const journey = snapshotToEntity<Journey>(journeySnapshot);
      // Also set when this transaction runs again because its own answer got lost.
      const savedPost = snapshotToEntity<ProgressPost>(postSnapshot);

      if (!journey) {
        throw new Error('Journey not found');
      }

      if (inspiringPost?.isPrivate && !journey.isPrivate) {
        throw new StepInspirationError('private');
      }

      const isAlreadyInJourney = savedPost?.journeyId === journey.id;

      // An earlier try arrived only after the step was looked up above.
      if (savedPost && !isAlreadyInJourney && savedPost.journeyId !== earlierPost?.journeyId) {
        throw new Error('The step changed while saving it');
      }

      const now = new Date();
      const newPost: ProgressPost = {
        id: postRef.id,
        userId: uid,
        journeyId: journey.id,
        journeyTitle: journey.title,
        journeyCategory: journey.category,
        isPrivate: journey.isPrivate,
        content,
        mediaFiles: request.mediaFiles,
        linkUrl,
        hashtags: normalizeHashtags(request.hashtags),
        isMilestone: request.isMilestone,
        moment: request.moment,
        inspiredFromPostId: inspiringPost?.id,
        inspiredBy,
        likesCount: savedPost?.likesCount ?? 0,
        commentsCount: savedPost?.commentsCount ?? 0,
        createdAt: now,
        updatedAt: now,
      };
      const isCoverReplaced =
        savedPost !== null && isCoverFromPost(journey.coverImageUrl, savedPost);
      const newPhotoUrl = getPhotoUrls(newPost)[0];

      // Same here: the photos of the older steps were not looked up.
      if (isCoverReplaced && !newPhotoUrl && !remainingPosts) {
        throw new Error('The step changed while saving it');
      }

      const olderCoverUrl = isCoverReplaced
        ? (remainingPosts?.newestPhotoUrl ?? deleteField())
        : journey.coverImageUrl;

      transaction.set(postRef, newPost);
      transaction.update(journeyRef, {
        ...(!isAlreadyInJourney && { stepsCount: increment(1) }),
        lastStepAt: now,
        updatedAt: now,
        // The cover is always the newest step photo.
        coverImageUrl: newPhotoUrl ?? olderCoverUrl,
      });

      if (!savedPost) {
        transaction.update(doc(this.ctx.db, 'users', uid), { stepsCount: increment(1) });
      }

      if (savedPost && !isAlreadyInJourney && remainingPosts && earlierJourneySnapshot?.exists()) {
        transaction.update(
          earlierJourneyRef,
          toJourneyWithoutPost(earlierJourneySnapshot, savedPost, remainingPosts),
        );
      }

      const stepsCount = (journey.stepsCount ?? 0) + (isAlreadyInJourney ? 0 : 1);
      return { post: newPost, journey: { ...journey, stepsCount }, replacedPost: savedPost };
    });

    // When the transaction ran twice, replacedPost already has the new photos.
    const earlierPhotos = earlierPost?.mediaFiles ?? replacedPost?.mediaFiles ?? [];
    // Not awaited: the step is saved, and the photos it no longer shows can go later.
    void deleteStoredPhotos(this.ctx, toPhotosNotInPost(earlierPhotos, saved.post));
    return saved;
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

  private getStoredPost = async (postId: string): Promise<ProgressPost | null> =>
    snapshotToEntity<ProgressPost>(await getDoc(doc(this.ctx.db, 'posts', postId)));

  private getPostFromServer = async (postId: string): Promise<ProgressPost | null> =>
    snapshotToEntity<ProgressPost>(await getDocFromServer(doc(this.ctx.db, 'posts', postId)));

  /** The step as an earlier try saved it, although the app never heard back. */
  private getEarlierPost = async (stepId: string | undefined): Promise<ProgressPost | null> => {
    if (!stepId) {
      return null;
    }

    return this.getPostFromServer(stepId);
  };

  private getInspiringPost = async (stepId: string | undefined): Promise<ProgressPost | null> => {
    if (!stepId) {
      return null;
    }

    const [storedPost, hiddenUserIds] = await Promise.all([
      getEntityIfReadable<ProgressPost>(doc(this.ctx.db, 'posts', stepId)),
      getHiddenUserIds(this.ctx),
    ]);

    if (!storedPost || hiddenUserIds.has(storedPost.userId)) {
      throw new StepInspirationError('missing');
    }

    return storedPost;
  };

  private toInspiration = async (
    inspiringPost: ProgressPost | null,
  ): Promise<StepInspiration | undefined> => {
    if (!inspiringPost) {
      return undefined;
    }

    const author = snapshotToEntity<StoredUser>(
      await getDoc(doc(this.ctx.db, 'users', inspiringPost.userId)),
    );

    return {
      stepId: inspiringPost.id,
      authorId: inspiringPost.userId,
      authorUsername: author?.username ?? '',
      authorAvatarUrl: author?.avatarUrl,
      excerpt: toInspirationExcerpt(inspiringPost.content),
    };
  };
}

export default FirestorePostController;
