import type { StepExcerpt } from './StepExcerpt.type.mts';
import type { StepWithOutcome } from './StepWithOutcome.type.mts';

/** The steps before and after a place in a journey. Null where there is none. */
export interface StepNeighbors {
  previousStep: StepExcerpt | null;
  nextStep: StepExcerpt | null;
}

/** The Step screen: one step with what it led to and the steps around it. */
export interface StepWithNeighbors extends StepWithOutcome, StepNeighbors {}
