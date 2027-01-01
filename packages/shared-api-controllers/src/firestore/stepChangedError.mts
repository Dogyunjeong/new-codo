import { toDate } from './mappers.mts';
import { startOverWhen } from './startOverWhen.mts';

/** A step or its journey changed after it was looked up, such as from another device. */
export class StepChangedError extends Error {
  constructor() {
    super('The step changed while saving it');
    this.name = 'StepChangedError';
  }
}

interface ChangingDocument {
  updatedAt?: Date;
}

/**
 * Whether a post or a journey is still the one that was looked up. Whatever changes how a post
 * counts, or the totals of a journey, also writes `updatedAt`. Null for one that does not exist.
 */
export const isSameVersion = (
  document: ChangingDocument | null,
  lookedUpDocument: ChangingDocument | null,
): boolean =>
  toDate(document?.updatedAt).getTime() === toDate(lookedUpDocument?.updatedAt).getTime();

/** The transaction throws a StepChangedError when what was looked up for it is out of date. */
export const startOverWhenStepChanged = async <T,>(
  lookUpAndSave: (isStartedOver: boolean) => Promise<T>,
): Promise<T> => startOverWhen((error) => error instanceof StepChangedError, lookUpAndSave);
