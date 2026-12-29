import type { JourneyLineStep, StepExcerpt } from '../steps/StepLine.type.mts';
import type { StepMoment } from '../steps/StepDetails.type.mts';
import type { JourneySummary } from './JourneySummary.type.mts';

/** A step without its words, such as the one that another person's step answers. */
export interface StepMark {
  stepId: string;
  happenedAt: Date;
  moment: StepMoment;
  isMilestone: boolean;
  isPrivate: boolean;
}

/** Another person's public step that was inspired by one of the reader's own. */
export interface StepAnswer {
  ownStep: StepMark;
  answer: StepExcerpt;
}

/** A journey on My Journeys, with the private steps in it: only for its owner. */
export interface OwnJourney extends JourneySummary {
  lastStep: JourneyLineStep | null;
  latestAnswer: StepAnswer | null;
}
