import type { User as FirebaseUser } from 'firebase/auth';
import type { SignInErrorCode } from './SignInError';
import { readErrorCode } from './toSignInError';

/** `unknown`: Firebase gave no answer, for example without a connection. */
export type LoginExistence = 'exists' | 'gone' | 'unknown';

/**
 * What a token refresh fails with once the login is deleted. Firebase answers
 * the same when a new password ended the session, so this alone proves no deletion.
 */
const LOGIN_GONE_CODES = [
  'auth/user-token-expired',
  'auth/user-not-found',
  // The auth emulator's answer.
  'auth/invalid-refresh-token',
];

/** Why signing in again can fail for a login that was deleted meanwhile. */
const POSSIBLE_CODES_OF_GONE_LOGIN: SignInErrorCode[] = [
  'wrongCredentials',
  'wrongAccount',
  'unknown',
];

export const isLoginGoneError = (error: unknown): boolean =>
  LOGIN_GONE_CODES.includes(readErrorCode(error) ?? '');

export const canLoginBeGone = (errorCode: SignInErrorCode): boolean =>
  POSSIBLE_CODES_OF_GONE_LOGIN.includes(errorCode);

/** A token on the device stays valid for up to an hour after the login is gone. Only a new one tells. */
export const assertLoginExists = async (firebaseUser: FirebaseUser): Promise<void> => {
  await firebaseUser.getIdToken(true);
};

export const checkLoginExistence = async (firebaseUser: FirebaseUser): Promise<LoginExistence> => {
  try {
    await assertLoginExists(firebaseUser);

    return 'exists';
  } catch (error) {
    return isLoginGoneError(error) ? 'gone' : 'unknown';
  }
};
