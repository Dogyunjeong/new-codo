import Constants from 'expo-constants';
import { User as FirebaseUser } from 'firebase/auth';
import { isUsingFirebaseEmulators } from '../../config/environment';
import { getFirebaseApp } from '../firebase/firebase.init';
import { APPLE_PROVIDER_ID } from './linkedProviders';

const REVOKE_TOKEN_URL = 'https://identitytoolkit.googleapis.com/v2/accounts:revokeToken';

class AppleAccessRevocationError extends Error {
  constructor(reason: string) {
    super(`Apple access was not revoked: ${reason}`);
    this.name = 'AppleAccessRevocationError';
  }
}

const createRequestHeaders = (): Record<string, string> => {
  const jsonHeaders = { 'Content-Type': 'application/json' };
  const iosBundleIdentifier = Constants.expoConfig?.ios?.bundleIdentifier;

  if (!iosBundleIdentifier) {
    return jsonHeaders;
  }

  return { ...jsonHeaders, 'X-Ios-Bundle-Identifier': iosBundleIdentifier };
};

const readFailureReason = async (response: Response): Promise<string> => {
  const body = await response.json().catch(() => null);

  return body?.error?.message ?? `HTTP ${response.status}`;
};

/**
 * Ends this app's access to the person's Apple account. Apple's code works once, for five minutes.
 *
 * The Firebase JS SDK can only revoke an access token, which Apple's dialog on iOS doesn't give.
 * So this sends the request that Firebase's iOS SDK sends in revokeToken(withAuthorizationCode:).
 * Like that SDK it leaves out `redirectUri`, because Apple's dialog on iOS has no redirect.
 */
export const revokeAppleAccess = async (
  firebaseUser: FirebaseUser,
  authorizationCode: string,
): Promise<void> => {
  // The auth emulator can't revoke, and a real Apple code must not go to the live service from here.
  if (isUsingFirebaseEmulators()) {
    throw new AppleAccessRevocationError('the Firebase emulators do not support it');
  }

  const idToken = await firebaseUser.getIdToken();
  const apiKey = encodeURIComponent(getFirebaseApp().options.apiKey ?? '');
  const response = await fetch(`${REVOKE_TOKEN_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: createRequestHeaders(),
    body: JSON.stringify({
      providerId: APPLE_PROVIDER_ID,
      tokenType: 'CODE',
      token: authorizationCode,
      idToken,
    }),
  });

  if (!response.ok) {
    throw new AppleAccessRevocationError(await readFailureReason(response));
  }
};
