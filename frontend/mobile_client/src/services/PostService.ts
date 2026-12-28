/**
 * PostService - Service for steps, the reactions to them and their comments
 *
 * Uses ApiClientManager's shared controllers to ensure
 * auth handlers are properly configured.
 */

import type {
  CommentDetails,
  FileTypes,
  JourneyLineStep,
  StepDetails,
  StepMoment,
  StepNeighbors,
  StepOnLine,
  StepStory,
} from '@base/shared-types';
import { isStepSaveRefused } from '@base/shared-api-controllers/firestore';
import { ApiClientManager } from './api/ApiClientManager';

export interface CreateStepInput {
  /** From createStepId. Keep it when trying again, or the step can be saved twice. */
  stepId: string;
  journeyId: string;
  /** True keeps this step to its author, also in a public journey. */
  isPrivate?: boolean;
  /** Any time on the day the user picked. Leave it out for today. */
  happenedAt?: Date;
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

  /** For the Step screen. Null when the step no longer exists; throws when it is private. */
  async getStepOnLine(stepId: string): Promise<StepOnLine | null> {
    return this.postController.getStepOnLine(stepId);
  }

  /** For the Journey screen: every step the reader may see, the first one first. */
  async getJourneyLine(journeyId: string): Promise<JourneyLineStep[]> {
    return this.postController.getJourneyLine(journeyId);
  }

  /** For the top of Home: the signed-in user's step that happened last. Null without steps. */
  async getOwnLastStep(): Promise<StepStory | null> {
    return this.postController.getOwnLastStep();
  }

  /**
   * For Next Step: the own steps that a new one would stand between. Give the day the
   * user picked, or leave it out for today.
   */
  async getOwnStepsAround(journeyId: string, happenedAt?: Date): Promise<StepNeighbors> {
    return this.postController.getOwnStepsAround(journeyId, happenedAt);
  }

  /**
   * The public steps of others that were inspired by this one, newest first. Only the
   * latest 300 are looked at, so a step with more answers does not show its oldest ones.
   */
  async getStepsInspiredBy(stepId: string): Promise<StepDetails[]> {
    return this.postController.getStepsInspiredBy(stepId);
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

  /**
   * Keep a saved step to its author, or open it to everyone again. Making it private
   * also takes its words out of the steps of others that quote it, for good.
   */
  async setStepPrivate(stepId: string, isPrivate: boolean, sharingId?: string): Promise<void> {
    return this.postController.setStepPrivate(stepId, isPrivate, sharingId);
  }

  /** Names one try to open a step to everyone, for `undoStepSharing`. Works offline. */
  createSharingId(): string {
    return this.postController.createSharingId();
  }

  /** Makes a step private that this try opened. One opened in another way since stays open. */
  async undoStepSharing(stepId: string, sharingId: string): Promise<void> {
    return this.postController.undoStepSharing(stepId, sharingId);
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
