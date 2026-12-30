import type { StepDetails } from './StepDetails.type.mts';
import type { StepExcerpt } from './StepExcerpt.type.mts';

/** A step on Home, with the steps before it in the same journey. */
export interface StepStory extends StepDetails {
  /**
   * Up to six steps that happened before this one, the first of them first. Public ones
   * only, also in the reader's own journey. Empty without a journey.
   */
  journeySteps: StepExcerpt[];
}

/** One page of Home. A null cursor means there is nothing more to load. */
export interface StepStoryPage {
  stories: StepStory[];
  nextCursor: string | null;
}
