/**
 * PostService - Service for post-related operations
 *
 * Uses ApiClientManager's shared PostController to ensure
 * auth handlers are properly configured.
 */

import type { CommentDetails, FileTypes, StepDetails, StepMoment } from '@base/shared-types';
import { isStepSaveRefused } from '@base/shared-api-controllers/firestore';
import { ApiClientManager } from './api/ApiClientManager';
import { Post, Journey, CreatePostData } from './post/types';
import { AuthService } from './AuthService';
import { ProfileService } from './ProfileService';
import { enrichPostsWithAuthors } from '../utils/enrichPosts';

export interface CreateStepInput {
  /** From createStepId. Keep it when trying again, or the step can be saved twice. */
  stepId: string;
  journeyId: string;
  content: string;
  /** Photos as they are on the phone; they are uploaded with the step. */
  localPhotoUris: string[];
  linkUrl?: string;
  moment: StepMoment;
  isMilestone: boolean;
  hashtags: string[];
  inspiredFromStepId?: string;
}

export class PostService {
  private static instance: PostService;
  private apiClientManager: ApiClientManager;
  private authService: AuthService;
  private profileService: ProfileService;

  private constructor() {
    this.apiClientManager = ApiClientManager.getInstance();
    this.authService = AuthService.getInstance();
    this.profileService = ProfileService.getInstance();
  }

  static getInstance(): PostService {
    if (!PostService.instance) {
      PostService.instance = new PostService();
    }
    return PostService.instance;
  }

  private get postController() {
    return this.apiClientManager.postController;
  }

  // ----- Reading steps -----

  /** Null when the step no longer exists. */
  async getStep(stepId: string): Promise<StepDetails | null> {
    return this.postController.getStep(stepId);
  }

  async getStepsByUser(userId: string): Promise<StepDetails[]> {
    return this.postController.getStepsByUser(userId);
  }

  async getStepsByJourney(journeyId: string): Promise<StepDetails[]> {
    return this.postController.getStepsByJourney(journeyId);
  }

  async getSavedSteps(): Promise<StepDetails[]> {
    return this.postController.getSavedSteps();
  }

  /** The signed-in user's own steps that were inspired by another step. */
  async getRelatedSteps(): Promise<StepDetails[]> {
    return this.postController.getRelatedSteps();
  }

  // ----- Changing steps -----

  createStepId(): string {
    return this.postController.createStepId();
  }

  async createStep({ localPhotoUris, ...step }: CreateStepInput): Promise<StepDetails> {
    const { mediaController } = this.apiClientManager;
    const mediaFiles = await mediaController.uploadPhotos(localPhotoUris);

    try {
      return await this.postController.createStep({ ...step, mediaFiles });
    } catch (error) {
      if (isStepSaveRefused(error)) {
        // Not awaited: the check would only hold back the error.
        void this.deletePhotosNotInStep(step.stepId, mediaFiles);
      }

      throw error;
    }
  }

  /**
   * An earlier try may have saved the step although it reported a failure. So photos
   * go only once the server says that the step does not show them.
   */
  private async deletePhotosNotInStep(
    stepId: string,
    photos: FileTypes.UploadedMediaFile[],
  ): Promise<void> {
    if (photos.length === 0) {
      return;
    }

    try {
      const unusedPhotos = await this.postController.getPhotosNotInStep(stepId, photos);
      await this.apiClientManager.mediaController.deletePhotos(unusedPhotos);
    } catch (error) {
      console.warn('[PostService] Kept photos that may belong to a saved step:', error);
    }
  }

  async deleteStep(stepId: string): Promise<void> {
    return this.postController.deleteStep(stepId);
  }

  async setStepLiked(stepId: string, isLiked: boolean): Promise<void> {
    return this.apiClientManager.reactionController.setStepLiked(stepId, isLiked);
  }

  async setStepSaved(stepId: string, isSaved: boolean): Promise<void> {
    return this.apiClientManager.reactionController.setStepSaved(stepId, isSaved);
  }

  // ----- Comments -----

  async getComments(stepId: string): Promise<CommentDetails[]> {
    return this.apiClientManager.commentController.getComments(stepId);
  }

  async addComment(
    stepId: string,
    content: string,
    parentCommentId?: string,
  ): Promise<CommentDetails> {
    return this.apiClientManager.commentController.addComment(stepId, content, parentCommentId);
  }

  async deleteComment(stepId: string, commentId: string): Promise<void> {
    return this.apiClientManager.commentController.deleteComment(stepId, commentId);
  }

  // ----- Old screens only: remove together with them -----

  async createPost(postData: CreatePostData): Promise<Post> {
    const { post } = await this.postController.createPost({
      journeyId: postData.journeyId,
      content: postData.content || postData.title || '',
      hashtags: postData.tags ?? [],
      mediaFiles: [],
      moment: null,
      isMilestone: false,
    });

    return post as unknown as Post;
  }

  async getPosts(userId?: string): Promise<Post[]> {
    try {
      let targetUserId = userId;

      if (!targetUserId) {
        const currentUser = await this.authService.getCurrentUser();
        targetUserId = currentUser?.userId;
      }

      if (!targetUserId) {
        console.warn('[PostService] No user ID available for fetching posts');
        return [];
      }

      const posts = await this.postController.getUserPosts(targetUserId);
      const enriched = await enrichPostsWithAuthors(posts, (id) =>
        this.apiClientManager.profileController.getUserProfile(id),
      );
      return enriched as unknown as Post[];
    } catch (error) {
      console.error('[PostService] Failed to fetch posts:', error);
      return [];
    }
  }

  async getPostById(postId: string): Promise<Post | undefined> {
    try {
      const { post } = await this.postController.getPost(postId);
      return (post ?? undefined) as unknown as Post | undefined;
    } catch (error) {
      console.error('[PostService] Failed to fetch post:', error);
      return undefined;
    }
  }

  async updatePost(postId: string, updates: Partial<Post>): Promise<Post> {
    const { post } = await this.postController.updatePost(postId, { content: updates.content });
    return post as unknown as Post;
  }

  async deletePost(postId: string): Promise<boolean> {
    try {
      await this.deleteStep(postId);
      return true;
    } catch (error) {
      console.error('[PostService] Failed to delete post:', error);
      return false;
    }
  }

  async likePost(postId: string): Promise<Post> {
    await this.setStepLiked(postId, true);
    const { post } = await this.postController.getPost(postId);
    return post as unknown as Post;
  }

  async getJourneys(userId?: string): Promise<Journey[]> {
    return this.profileService.getUserJourneys(userId);
  }

  async getUserJourneys(): Promise<Journey[]> {
    const currentUser = await this.authService.getCurrentUser();

    if (!currentUser) {
      return [];
    }

    return this.profileService.getUserJourneys(currentUser.userId);
  }

  async createJourney(goalData: Partial<Journey>): Promise<Journey> {
    return this.profileService.createJourney({
      title: goalData.title || 'New Journey',
      description: goalData.description,
      isPrivate: goalData.isPrivate || false,
    });
  }

  async updateJourney(goalId: string, updates: Partial<Journey>): Promise<Journey> {
    return this.profileService.updateJourney(goalId, {
      title: updates.title,
      description: updates.description,
      isPrivate: updates.isPrivate,
    });
  }

  async deleteJourney(goalId: string): Promise<boolean> {
    return this.profileService.deleteJourney(goalId);
  }

  setAccessToken(token: string): void {
    this.postController.setAccessToken(token);
  }

  // Backward compatibility aliases
  async getUserGoals(userId?: string): Promise<Journey[]> {
    return this.getJourneys(userId);
  }

  async createGoal(goalData: Partial<Journey>): Promise<Journey> {
    return this.createJourney(goalData);
  }
}
