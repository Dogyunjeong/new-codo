import type { AuthorDetails } from '../users/UserSummary.type.mts';
import type { StepDetails } from './StepDetails.type.mts';
import type { StepExcerpt } from './StepExcerpt.type.mts';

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

/** A step on the Journey screen, or the last step of a journey on My Journeys. */
export interface StepWithOutcome extends StepDetails {
  outcome: StepOutcome;
}
