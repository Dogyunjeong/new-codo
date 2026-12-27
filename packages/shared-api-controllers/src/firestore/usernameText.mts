import { RESERVED_USERNAMES, USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from './types.mts';

const ALLOWED_CHARACTERS = /^[a-z0-9_]+$/;

// Firestore keeps document ids of this form for itself.
const FIRESTORE_OWN_ID = /^__.*__$/;

/** The form in which a username is stored: '@Brave_Comet ' becomes 'brave_comet'. */
export const normalizeUsername = (text: string): string =>
  text.trim().replace(/^@/, '').toLowerCase();

const hasValidFormat = (username: string): boolean =>
  username.length >= USERNAME_MIN_LENGTH &&
  username.length <= USERNAME_MAX_LENGTH &&
  ALLOWED_CHARACTERS.test(username) &&
  !FIRESTORE_OWN_ID.test(username);

/**
 * Why nobody may use a normalized username, or null when it may be used.
 * firestore.rules has the same limits.
 */
export const findUsernameProblem = (username: string): 'invalid' | 'reserved' | null => {
  if (!hasValidFormat(username)) {
    return 'invalid';
  }

  if (RESERVED_USERNAMES.includes(username)) {
    return 'reserved';
  }

  return null;
};

export const isUsernameValid = (username: string): boolean =>
  findUsernameProblem(username) === null;
