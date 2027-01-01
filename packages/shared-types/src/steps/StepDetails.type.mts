import type { JourneyCategory } from '../journeys/JourneyCategory.type.mts';
import type { AuthorDetails } from '../users/UserSummary.type.mts';
import type { PostSource } from '../partners/PostSource.type.mts';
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
  /** The author's name as it is now. Only filled in when a step is read, never stored. */
  authorDisplayName?: string;
  authorAvatarUrl?: string;
  excerpt: string;
}

/** The journey a step belongs to, as shown on the step. */
export interface StepJourney {
  journeyId: string;
  title: string;
  category: JourneyCategory;
  /** Holds the private steps too, but only for the owner of the journey. */
  stepsCount: number;
  /** Whether the whole journey is private, and with it every step in it. */
  isPrivate: boolean;
}

/** A step with everything a card or the step page needs to show it. */
export interface StepDetails {
  id: string;
  author: AuthorDetails;
  journey: StepJourney | null;
  /** The author keeps this one step to themselves, whatever the journey is. */
  isPrivate: boolean;
  /** The partner app it was shared from. Missing on steps shared in Ziririt itself. */
  source?: PostSource;
  content: string;
  photoUrls: string[];
  linkUrl?: string;
  /** Lowercase, each with its leading '#'. */
  hashtags: string[];
  moment: StepMoment;
  isMilestone: boolean;
  /**
   * Also null when the quoted step was deleted or the reader may not read it, when the
   * quoted author has no profile any more, or when a block hides them and the reader from
   * each other.
   */
  inspiredBy: StepInspiration | null;
  /** When it happened: the day the author picked, or else the moment of sharing. */
  happenedAt: Date;
  /** When it was shared. Feeds are sorted by this, journeys by `happenedAt`. */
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
  /** True keeps this step to its author, also in a public journey. */
  isPrivate?: boolean;
  /**
   * Any time on the day the user picked, also in the past. Leave it out for today.
   * Throws when the day is still to come.
   */
  happenedAt?: Date;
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
