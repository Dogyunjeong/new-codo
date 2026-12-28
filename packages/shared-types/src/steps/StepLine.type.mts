import type { AuthorDetails } from '../users/UserSummary.type.mts';
import type { StepDetails, StepMoment } from './StepDetails.type.mts';

/** A neighbouring step on the line, short enough to stand beside another step. */
export interface StepExcerpt {
  stepId: string;
  author: AuthorDetails;
  /** Empty when the step holds only photos. */
  excerpt: string;
  hasPhotos: boolean;
  moment: StepMoment;
  isMilestone: boolean;
  isPrivate: boolean;
  happenedAt: Date;
}

/**
 * What a step led to: the public steps of other people that were inspired by it.
 * Leaves out people hidden by a block.
 */
export interface StepOutcome {
  /** Up to three, the latest first. */
  people: AuthorDetails[];
  peopleCount: number;
  latestStep: StepExcerpt | null;
}

/** A step on Home, with the step before it in the same journey. */
export interface StepStory extends StepDetails {
  /** Null for the first step of a journey. Private ones only in the reader's own journey. */
  previousStep: StepExcerpt | null;
  /** False when a later step of the journey exists, such as after sharing an earlier day. */
  isLastStep: boolean;
  outcome: StepOutcome;
}

/** One page of Home. A null cursor means there is nothing more to load. */
export interface StepStoryPage {
  stories: StepStory[];
  nextCursor: string | null;
}

/** A step on the Journey screen. */
export interface JourneyLineStep extends StepDetails {
  outcome: StepOutcome;
  /**
   * Up to three people who are with the author, the latest first. Leaves out the
   * reader and the author, so use `isLikedByMe` for the word "You". On the Journey
   * screen it is filled only in the reader's own journey.
   */
  likedBy: AuthorDetails[];
}

/** The Step screen: one step with everything around it. */
export interface StepOnLine extends JourneyLineStep {
  previousStep: StepExcerpt | null;
  /** Null when this is where the author is now. */
  nextStep: StepExcerpt | null;
}

/** The steps before and after a place in a journey. */
export interface StepNeighbors {
  previousStep: StepExcerpt | null;
  nextStep: StepExcerpt | null;
}
