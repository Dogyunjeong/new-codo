import type { StepExcerpt } from '../steps/StepExcerpt.type.mts';
import type { StepWithOutcome } from '../steps/StepWithOutcome.type.mts';
import type { JourneySummary } from './JourneySummary.type.mts';

/** Another person's public step that was inspired by one of the reader's own. */
export interface StepAnswer {
  ownStep: Pick<StepExcerpt, 'stepId' | 'happenedAt'>;
  answer: StepExcerpt;
}

/** A journey on My Journeys, with the private steps in it: only for its owner. */
export interface OwnJourney extends JourneySummary {
  lastStep: StepWithOutcome | null;
  latestAnswer: StepAnswer | null;
}
