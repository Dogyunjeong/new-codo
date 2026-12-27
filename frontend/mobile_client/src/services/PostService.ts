/**
 * PostService - Service for steps, the reactions to them and their comments
 *
 * Uses ApiClientManager's shared controllers to ensure
 * auth handlers are properly configured.
 */

import type { CommentDetails, FileTypes, StepDetails, StepMoment } from '@base/shared-types';
import { isStepSaveRefused } from '@base/shared-api-controllers/firestore';
import { ApiClientManager } from './api/ApiClientManager';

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

  private constructor() {
    this.apiClientManager = ApiClientManager.getInstance();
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
}
