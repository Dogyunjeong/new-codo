import { FirestoreBaseController } from './FirestoreContext.mts';
import { fetchJourneyLine } from './journeyLine.mts';
import { removePostFromJourney } from './journeyPostRemoval.mts';
import { fetchOwnLastStep } from './ownLastStep.mts';
import { fetchOwnInspiredPosts, fetchSavedPosts } from './ownPostQueries.mts';
import { createPostId, createSharingId, getPostFromServer } from './postLookups.mts';
import { getPhotosNotInPost } from './postPhotos.mts';
import { setPostPrivate, undoPostSharing } from './postPrivacy.mts';
import { fetchPostsByJourney, fetchPostsByUser, loadVisiblePost } from './postQueries.mts';
import { savePost } from './postSaving.mts';
import { buildStepDetails, toStepDetails } from './stepDetails.mts';
import { fetchOwnStepsAround } from './stepNeighbors.mts';
import { fetchStepOnLine } from './stepOnLine.mts';
import { fetchStepsInspiredBy } from './stepOutcomes.mts';
import { compareLatestStepFirst } from './stepTime.mts';
import type {
  CreateStepRequest,
  FileTypes,
  JourneyLineStep,
  StepDetails,
  StepNeighbors,
  StepOnLine,
  StepStory,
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
    const { post } = await loadVisiblePost(this.ctx, stepId);

    if (!post) {
      return null;
    }

    const [step] = await buildStepDetails(this.ctx, [post]);
    return step;
  };

  /**
   * One step with the steps around it. Null when it no longer exists or its author is
   * hidden by a block. Throws when it is someone else's private step.
   */
  public getStepOnLine = async (stepId: string): Promise<StepOnLine | null> =>
    fetchStepOnLine(this.ctx, stepId);

  /**
   * Every step of a journey that the reader may see, the first one first. Throws for
   * someone else's private journey.
   */
  public getJourneyLine = async (journeyId: string): Promise<JourneyLineStep[]> =>
    fetchJourneyLine(this.ctx, journeyId);

  /** The signed-in user's step that happened last, in any journey. Null without steps. */
  public getOwnLastStep = async (): Promise<StepStory | null> => fetchOwnLastStep(this.ctx);

  /**
   * The own steps that a new one would stand between. Without a day it happens today.
   * Throws when the day is still to come.
   */
  public getOwnStepsAround = async (journeyId: string, happenedAt?: Date): Promise<StepNeighbors> =>
    fetchOwnStepsAround(this.ctx, journeyId, happenedAt);

  /** The public steps of other people that were inspired by a step, newest first. */
  public getStepsInspiredBy = async (stepId: string): Promise<StepDetails[]> =>
    fetchStepsInspiredBy(this.ctx, stepId);

  public getStepsByUser = async (userId: string): Promise<StepDetails[]> =>
    buildStepDetails(this.ctx, await fetchPostsByUser(this.ctx, userId));

  /** The step that happened last comes first. */
  public getStepsByJourney = async (journeyId: string): Promise<StepDetails[]> => {
    const posts = await fetchPostsByJourney(this.ctx, journeyId);
    return buildStepDetails(this.ctx, [...posts].sort(compareLatestStepFirst));
  };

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
    const { post, ...surroundings } = await savePost(this.ctx, request);
    return toStepDetails(post, { ...surroundings, isLikedByMe: false, isSavedByMe: false });
  };

  /**
   * Keep an own step to its author, or open it again to everyone who can see its journey.
   * Safe to repeat. Making it private also takes its words out of public steps that quote
   * them, for good. Give every try to open it its own `sharingId`, for `undoStepSharing`.
   *
   * Throws a QuotesNotRemovedError when the step is private, but those words are still stored.
   */
  public setStepPrivate = async (
    stepId: string,
    isPrivate: boolean,
    sharingId?: string,
  ): Promise<void> => setPostPrivate(this.ctx, stepId, isPrivate, sharingId);

  /** An id for one try to open a step to others. Works without a connection. */
  public createSharingId = (): string => createSharingId(this.ctx);

  /**
   * After a try to open a step failed, or its answer got lost: make the step private, unless
   * its author opened it in another way since. Also stops the try when it arrives late.
   * Throws a QuotesNotRemovedError like `setStepPrivate`.
   */
  public undoStepSharing = async (stepId: string, sharingId: string): Promise<void> =>
    undoPostSharing(this.ctx, stepId, sharingId);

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
}

export default FirestorePostController;
