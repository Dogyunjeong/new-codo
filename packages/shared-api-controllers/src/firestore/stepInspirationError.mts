/** 'missing' also covers steps that are private or hidden by a block for this user. */
export type StepInspirationErrorCode = 'missing' | 'private';

const MESSAGES: Record<StepInspirationErrorCode, string> = {
  missing: 'The inspiring step no longer exists',
  private: 'A public step cannot quote a private one',
};

/**
 * Why a step cannot be shared with its inspiring step. Trying again does not
 * help: the user has to remove the inspiration, or for 'private' may also keep
 * the step private or pick a private journey. Screens show their own text for
 * each code.
 */
export class StepInspirationError extends Error {
  constructor(public readonly code: StepInspirationErrorCode) {
    super(MESSAGES[code]);
    this.name = 'StepInspirationError';
  }
}
