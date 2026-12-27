import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
import type { AuthorDetails } from '../users/UserSummary.type.mts';
import type { UploadedMediaFile } from '../shared/File.type.mts';

/** Longest text a step or a comment may hold. Also enforced in firestore.rules. */
export const STEP_CONTENT_MAX_LENGTH = 500;

export type StepMoment = 'up' | 'down' | null;

/** A copy of the inspiring step, taken when the new step is created. */
export interface StepInspiration {
  stepId: string;
  /** Missing on quotes from before people could block each other. */
  authorId?: string;
  authorUsername: string;
  authorAvatarUrl?: string;
  excerpt: string;
}

/** The journey a step belongs to, as shown on the step. */
export interface StepJourney {
  journeyId: string;
  title: string;
  category: JourneyCategory;
  stepsCount: number;
}

/** A step with everything a card or the step page needs to show it. */
export interface StepDetails {
  id: string;
  author: AuthorDetails;
  journey: StepJourney | null;
  content: string;
  photoUrls: string[];
  linkUrl?: string;
  /** Lowercase, each with its leading '#'. */
  hashtags: string[];
  moment: StepMoment;
  isMilestone: boolean;
  /**
   * Also null when the quoted author has no profile any more, or when a block hides
   * them and the reader from each other. A quote without `authorId` is always shown.
   */
  inspiredBy: StepInspiration | null;
  createdAt: Date;
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
  isSavedByMe: boolean;
}

export interface CreateStepRequest {
  /**
   * Chosen before the first try and kept for every next one, so that trying again
   * never saves the step twice. Without it, every request saves a new step.
   */
  stepId?: string;
  journeyId: string;
  content: string;
  mediaFiles: UploadedMediaFile[];
  linkUrl?: string;
  moment: StepMoment;
  isMilestone: boolean;
  hashtags: string[];
  inspiredFromStepId?: string;
}

/** One page of a feed. A null cursor means there is nothing more to load. */
export interface StepPage {
  steps: StepDetails[];
  nextCursor: string | null;
}
