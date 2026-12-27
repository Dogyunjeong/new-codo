export type UsernameErrorCode = 'taken' | 'reserved' | 'invalid';

/** Why a username could not be chosen. Screens show their own text for each code. */
export class UsernameError extends Error {
  constructor(public readonly code: UsernameErrorCode) {
    super(`The username is ${code}`);
    this.name = 'UsernameError';
  }
}
