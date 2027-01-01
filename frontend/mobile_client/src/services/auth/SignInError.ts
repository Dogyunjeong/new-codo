export type SignInErrorCode =
  | 'wrongCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidEmail'
  | 'offline'
  | 'tooManyAttempts'
  | 'cancelled'
  /** Another Google or Apple account than the one that is signed in. */
  | 'wrongAccount'
  /** Firebase deletes a login only shortly after the person signed in. */
  | 'signInTooOld'
  /** Meanwhile somebody else, or nobody, is signed in. */
  | 'accountChanged'
  /** The login was deleted, or its password changed elsewhere. Firebase doesn't say which. */
  | 'sessionEnded'
  | 'usernameTaken'
  | 'usernameNotAllowed'
  | 'unknown';

/**
 * The only error the sign-in, sign-up and reset methods of useAuth() reject with.
 * Screens pick their text from `code`; `cause` keeps the original error for debugging.
 */
export class SignInError extends Error {
  readonly code: SignInErrorCode;

  constructor(code: SignInErrorCode, cause?: unknown) {
    super(`Sign-in failed: ${code}`, { cause });
    this.name = 'SignInError';
    this.code = code;
  }
}
