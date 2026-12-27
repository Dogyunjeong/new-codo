import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocsFromServer,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getEntityIfReadable } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { getHiddenUserIds, toVisiblePosts } from './hiddenUsers.mts';
import { snapshotToEntity } from './mappers.mts';
import { commitWrites } from './onlineWrites.mts';
import { deleteCommentsAndLikes, deletePhotoFiles } from './postDeletion.mts';
import {
  fetchPosts,
  fetchPostsByJourney,
  fetchPostsByUser,
  newestPostsFirst,
} from './postQueries.mts';
import { normalizeHashtags } from './searchText.mts';
import { toInspirationExcerpt, toValidContent, toValidLinkUrl } from './stepContent.mts';
import { buildStepDetails, getPhotoUrls, toStepDetails } from './stepDetails.mts';
import { StepInspirationError } from './stepInspirationError.mts';
import { compareNewestFirst } from './stepPages.mts';
import { withoutQuotesOfDeletedAccounts } from './stepQuotes.mts';
import type {
  CreateStepRequest,
  Journey,
  ProgressPost,
  StepDetails,
  StepInspiration,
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

  /**
   * Everything the result needs is read before or while saving. A read that
   * failed afterwards would report a saved step as failed, and the app would
   * then delete its photos and offer to share it again.
   *
   * Throws a StepInspirationError when the inspiring step cannot be quoted.
   */
  public createStep = async (request: CreateStepRequest): Promise<StepDetails> => {
    const author = snapshotToEntity<StoredUser>(
      await getDoc(doc(this.ctx.db, 'users', requireUid(this.ctx))),
    );
    const { post, journey } = await this.saveNewPost(request);

    return toStepDetails(post, {
      author: author ?? undefined,
      journey,
      isLikedByMe: false,
      isSavedByMe: false,
    });
  };

  public deleteStep = async (stepId: string): Promise<void> => {
    const post = await this.getStoredPost(stepId);

    if (!post) {
      return;
    }

    const [latestRemainingPost, newestRemainingPhotoUrl] = await Promise.all([
      this.getLatestPostOfJourney(post, stepId),
      this.getNewestRemainingPhotoUrl(post),
    ]);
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

      const journey = snapshotToEntity<Journey>(journeySnapshot);

      if (!journey) {
        return;
      }

      const isCoverDeleted = getPhotoUrls(post).includes(journey.coverImageUrl ?? '');
      transaction.update(journeyRef, {
        stepsCount: lowerCount(journeySnapshot, 'stepsCount'),
        lastStepAt: latestRemainingPost?.createdAt ?? null,
        updatedAt: new Date(),
        ...(isCoverDeleted && { coverImageUrl: newestRemainingPhotoUrl ?? deleteField() }),
      });
    });

    await deletePhotoFiles(this.ctx, [post]);
  };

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
    const { post } = await this.saveNewPost(request);
    return { post };
  };

  private saveNewPost = async (
    request: CreateStepRequest,
  ): Promise<{ post: ProgressPost; journey: Journey }> => {
    const uid = requireUid(this.ctx);
    const content = toValidContent(request.content);

    if (!content && request.mediaFiles.length === 0) {
      throw new Error('Step is empty');
    }

    const linkUrl = toValidLinkUrl(request.linkUrl);
    const inspiringPost = await this.getInspiringPost(request.inspiredFromStepId);
    const inspiredBy = await this.toInspiration(inspiringPost);
    const postRef = doc(collection(this.ctx.db, 'posts'));
    const journeyRef = doc(this.ctx.db, 'journeys', request.journeyId);

    return runTransaction(this.ctx.db, async (transaction) => {
      const [journeySnapshot, postSnapshot] = await Promise.all([
        transaction.get(journeyRef),
        transaction.get(postRef),
      ]);
      const journey = snapshotToEntity<Journey>(journeySnapshot);
      const savedPost = snapshotToEntity<ProgressPost>(postSnapshot);

      if (!journey) {
        throw new Error('Journey not found');
      }

      // An earlier try was saved, but its answer got lost.
      if (savedPost) {
        return { post: savedPost, journey };
      }

      if (inspiringPost?.isPrivate && !journey.isPrivate) {
        throw new StepInspirationError('private');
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
        likesCount: 0,
        commentsCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      transaction.set(postRef, newPost);
      transaction.update(journeyRef, {
        stepsCount: increment(1),
        lastStepAt: now,
        updatedAt: now,
        // The cover is always the newest step photo.
        coverImageUrl: getPhotoUrls(newPost)[0] ?? journey.coverImageUrl,
      });
      transaction.update(doc(this.ctx.db, 'users', uid), { stepsCount: increment(1) });

      return { post: newPost, journey: { ...journey, stepsCount: (journey.stepsCount ?? 0) + 1 } };
    });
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

  /** Null when the post no longer exists or its author is hidden by a block. */
  private getVisiblePost = async (postId: string): Promise<ProgressPost | null> => {
    const [storedPost, hiddenUserIds] = await Promise.all([
      this.getStoredPost(postId),
      getHiddenUserIds(this.ctx),
    ]);
    const [visiblePost = null] = toVisiblePosts(storedPost ? [storedPost] : [], hiddenUserIds);
    return visiblePost;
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

  private getLatestPostOfJourney = async (
    { userId, journeyId }: ProgressPost,
    excludedPostId: string,
  ): Promise<ProgressPost | undefined> => {
    const latestPosts = await fetchPosts(
      this.ctx,
      where('userId', '==', userId),
      where('journeyId', '==', journeyId),
      ...newestPostsFirst,
      limit(2),
    );
    return latestPosts.find((post) => post.id !== excludedPostId);
  };

  /**
   * The journey's cover once the given post is gone. Firestore cannot search for
   * posts with photos, so this loads the whole journey, but only when the post has
   * photos: without any it cannot hold the cover.
   */
  private getNewestRemainingPhotoUrl = async (
    deletedPost: ProgressPost,
  ): Promise<string | undefined> => {
    if (getPhotoUrls(deletedPost).length === 0) {
      return undefined;
    }

    const posts = await fetchPosts(
      this.ctx,
      where('userId', '==', deletedPost.userId),
      where('journeyId', '==', deletedPost.journeyId),
      ...newestPostsFirst,
    );
    return posts.filter((post) => post.id !== deletedPost.id).flatMap(getPhotoUrls)[0];
  };
}

export default FirestorePostController;
