import type { SignInErrorCode } from './SignInError';
import { toSignInError } from './toSignInError';

/**
 * - `start`: nothing was deleted.
 * - `content`: something may be left of it.
 * - `login`: all content is gone, only the login is left.
 */
export type FailedDeletionStep = 'start' | 'content' | 'login';

/** The only error `deleteAccount` of useAuth() rejects with. Running it again finishes the job. */
export class AccountDeletionError extends Error {
  readonly failedStep: FailedDeletionStep;
  readonly reason: SignInErrorCode;

  constructor(failedStep: FailedDeletionStep, cause: unknown) {
    const { code } = toSignInError(cause);

    super(`Deleting the account failed at ${failedStep}: ${code}`, { cause });
    this.name = 'AccountDeletionError';
    this.failedStep = failedStep;
    this.reason = code;
  }
}
