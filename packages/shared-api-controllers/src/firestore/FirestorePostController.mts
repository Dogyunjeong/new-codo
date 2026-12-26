import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
} from 'firebase/firestore';
import { lowerCount } from './counts.mts';
import { getEntityIfReadable } from './documentLookups.mts';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { deleteCommentsAndLikes, deletePhotoFiles } from './postDeletion.mts';
import {
  fetchPosts,
  fetchPostsByJourney,
  fetchPostsByUser,
  newestPostsFirst,
} from './postQueries.mts';
import { normalizeHashtags } from './searchText.mts';
import { toInspirationExcerpt, toValidContent, toValidLinkUrl } from './stepContent.mts';
import { buildStepDetails, getPhotoUrls } from './stepDetails.mts';
import { compareNewestFirst } from './stepPages.mts';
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

  /** Null when the step no longer exists. Throws when it is someone else's private step. */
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

  /** Last saved first. Leaves out steps that were since deleted or made private. */
  public getSavedSteps = async (): Promise<StepDetails[]> => {
    const uid = requireUid(this.ctx);
    const savedSteps = await getDocs(
      query(collection(this.ctx.db, 'users', uid, 'savedSteps'), orderBy('createdAt', 'desc')),
    );
    const posts = await Promise.all(
      savedSteps.docs.map((savedStep) =>
        getEntityIfReadable<ProgressPost>(doc(this.ctx.db, 'posts', savedStep.id)),
      ),
    );

    return buildStepDetails(
      this.ctx,
      posts.filter((post): post is ProgressPost => post !== null),
    );
  };

  /** The signed-in user's own steps that were inspired by another step, newest first. */
  public getRelatedSteps = async (): Promise<StepDetails[]> => {
    const posts = await fetchPosts(
      this.ctx,
      where('userId', '==', requireUid(this.ctx)),
      where('inspiredFromPostId', '>', ''),
    );
    return buildStepDetails(this.ctx, [...posts].sort(compareNewestFirst));
  };

  // ----- Changing steps -----

  public createStep = async (request: CreateStepRequest): Promise<StepDetails> => {
    const { post } = await this.createPost(request);
    const [step] = await buildStepDetails(this.ctx, [post]);
    return step;
  };

  public deleteStep = async (stepId: string): Promise<void> => {
    const { post } = await this.getPost(stepId);

    if (!post) {
      return;
    }

    const latestRemainingPost = await this.getLatestPostOfJourney(post, stepId);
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
        ...(isCoverDeleted && { coverImageUrl: deleteField() }),
      });
    });

    await deletePhotoFiles(this.ctx, [post]);
  };

  // ----- Stored posts, used by the old screens -----

  public getPost = async (postId: string): Promise<{ post: ProgressPost | null }> => {
    const snapshot = await getDoc(doc(this.ctx.db, 'posts', postId));
    return { post: snapshotToEntity<ProgressPost>(snapshot) };
  };

  public getUserPosts = async (userId: string): Promise<ProgressPost[]> =>
    fetchPostsByUser(this.ctx, userId);

  public createPost = async (request: CreateStepRequest): Promise<{ post: ProgressPost }> => {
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

    const post = await runTransaction(this.ctx.db, async (transaction) => {
      const journey = snapshotToEntity<Journey>(await transaction.get(journeyRef));

      if (!journey) {
        throw new Error('Journey not found');
      }

      if (inspiringPost?.isPrivate && !journey.isPrivate) {
        throw new Error('A public step cannot quote a private one');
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
        // The first photo of a journey becomes its cover.
        coverImageUrl: journey.coverImageUrl ?? getPhotoUrls(newPost)[0],
      });
      transaction.update(doc(this.ctx.db, 'users', uid), { stepsCount: increment(1) });

      return newPost;
    });

    return { post };
  };

  public updatePost = async (
    postId: string,
    changes: UpdateProgressPostRequest,
  ): Promise<{ post: ProgressPost | null }> => {
    await updateDoc(doc(this.ctx.db, 'posts', postId), {
      content: changes.content === undefined ? undefined : toValidContent(changes.content),
      hashtags: changes.hashtags && normalizeHashtags(changes.hashtags),
      isMilestone: changes.isMilestone,
      mediaFiles: changes.mediaFiles,
      updatedAt: new Date(),
    });
    return this.getPost(postId);
  };

  private getInspiringPost = async (stepId: string | undefined): Promise<ProgressPost | null> => {
    if (!stepId) {
      return null;
    }

    const { post } = await this.getPost(stepId);

    if (!post) {
      throw new Error('The inspiring step no longer exists');
    }

    return post;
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
      authorUsername: author?.username ?? '',
      authorAvatarUrl: author?.avatarUrl,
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
}

export default FirestorePostController;
