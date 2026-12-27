import type { User as FirebaseUser } from 'firebase/auth';
import type { SignInErrorCode } from './SignInError';
import { readErrorCode } from './toSignInError';

/**
 * What a token refresh fails with once the session has ended. Firebase answers the
 * same for a deleted login and for a password changed elsewhere, so it never proves
 * that the login is gone.
 */
const SESSION_ENDED_CODES = [
  'auth/user-token-expired',
  'auth/user-not-found',
  // The auth emulator's answer.
  'auth/invalid-refresh-token',
];

/** How signing in again can fail when the session has ended meanwhile. */
const POSSIBLE_CODES_OF_ENDED_SESSION: SignInErrorCode[] = [
  'wrongCredentials',
  'wrongAccount',
  'unknown',
];

export const isSessionEndedError = (error: unknown): boolean =>
  SESSION_ENDED_CODES.includes(readErrorCode(error) ?? '');

export const canSessionHaveEnded = (errorCode: SignInErrorCode): boolean =>
  POSSIBLE_CODES_OF_ENDED_SESSION.includes(errorCode);

/** A token on the device stays valid for up to an hour after the login is gone. Only a new one tells. */
export const assertLoginExists = async (firebaseUser: FirebaseUser): Promise<void> => {
  await firebaseUser.getIdToken(true);
};

/** False when Firebase gave no answer, for example without a connection. */
export const hasSessionEnded = async (firebaseUser: FirebaseUser): Promise<boolean> => {
  try {
    await assertLoginExists(firebaseUser);

    return false;
  } catch (error) {
    return isSessionEndedError(error);
  }
};
