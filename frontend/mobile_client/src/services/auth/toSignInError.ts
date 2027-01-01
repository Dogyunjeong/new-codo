import { SignInError, SignInErrorCode } from './SignInError';

/** Android's CommonStatusCodes.NETWORK_ERROR, which the Google module passes on as text. */
const GOOGLE_ANDROID_NETWORK_ERROR = '7';

export const readErrorCode = (error: unknown): string | null => {
  if (typeof error !== 'object' || error === null || !('code' in error)) {
    return null;
  }

  return String(error.code);
};

const toSignInErrorCode = (errorCode: string | null): SignInErrorCode => {
  switch (errorCode) {
    // One code for all of these, so nobody can find out who has an account.
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/missing-password':
    case 'auth/invalid-credential':
      return 'wrongCredentials';
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return 'emailInUse';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'weakPassword';
    case 'auth/invalid-email':
    case 'auth/missing-email':
      return 'invalidEmail';
    // The data layer's UsernameError.
    case 'taken':
      return 'usernameTaken';
    case 'reserved':
    case 'invalid':
      return 'usernameNotAllowed';
    case 'auth/network-request-failed':
    case 'unavailable':
    case 'deadline-exceeded':
    case GOOGLE_ANDROID_NETWORK_ERROR:
      return 'offline';
    case 'auth/too-many-requests':
      return 'tooManyAttempts';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
    case 'auth/user-cancelled':
    case 'ERR_REQUEST_CANCELED':
      return 'cancelled';
    case 'auth/user-mismatch':
      return 'wrongAccount';
    case 'auth/requires-recent-login':
      return 'signInTooOld';
    // The data layer's AccountChangedError.
    case 'account-changed':
      return 'accountChanged';
    default:
      return 'unknown';
  }
};

/** Translates what Firebase Auth, Firestore, Google or Apple throw. */
export const toSignInError = (error: unknown): SignInError => {
  if (error instanceof SignInError) {
    return error;
  }

  return new SignInError(toSignInErrorCode(readErrorCode(error)), error);
};

/** Runs one step and makes sure it can only fail with a SignInError. */
export const withSignInErrors = async <Result>(run: () => Promise<Result>): Promise<Result> => {
  try {
    return await run();
  } catch (error) {
    throw toSignInError(error);
  }
};
