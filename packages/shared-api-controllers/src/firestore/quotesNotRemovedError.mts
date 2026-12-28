import { FirebaseError } from 'firebase/app';

/**
 * A step is private now, but its words are still stored in public steps that quote it. The app
 * hides them there. Making the step private once more tries to remove them again.
 */
export class QuotesNotRemovedError extends Error {
  /** Firestore's code of the cause, such as 'permission-denied', to tell whether a retry helps. */
  public readonly code?: string;

  constructor(public readonly cause: unknown) {
    super('The step is private, but its quotes could not be removed');
    this.name = 'QuotesNotRemovedError';
    this.code = cause instanceof FirebaseError ? cause.code : undefined;
  }
}
