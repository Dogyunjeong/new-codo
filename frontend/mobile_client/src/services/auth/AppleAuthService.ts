import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import {
  OAuthCredential,
  OAuthProvider,
  reauthenticateWithCredential,
  signInWithCredential,
  User as FirebaseUser,
} from 'firebase/auth';
import { getFirebaseAuth } from '../firebase/firebase.init';
import { APPLE_PROVIDER_ID } from './linkedProviders';

const NONCE_LENGTH = 32;
const NONCE_CHARACTERS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-._';

interface AppleCredential {
  oauthCredential: OAuthCredential;
  /** Apple gives the name only the first time a person signs in to this app. */
  displayName?: string;
  /** Works once and for five minutes. Needed to take back the app's access to the Apple account. */
  authorizationCode: string | null;
}

interface AppleSignInResult {
  firebaseUser: FirebaseUser;
  displayName?: string;
}

const createNonce = async (): Promise<string> => {
  const randomBytes = await Crypto.getRandomBytesAsync(NONCE_LENGTH);

  return Array.from(randomBytes, (byte) => NONCE_CHARACTERS[byte % NONCE_CHARACTERS.length]).join('');
};

const toDisplayName = (
  fullName: AppleAuthentication.AppleAuthenticationFullName | null,
): string | undefined => {
  if (!fullName) {
    return undefined;
  }

  return AppleAuthentication.formatFullName(fullName).trim() || undefined;
};

/** Shows Apple's dialog. Apple gets the hashed nonce and Firebase the raw one, to stop replays. */
const requestAppleCredential = async (): Promise<AppleCredential> => {
  const rawNonce = await createNonce();
  const hashedNonce = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawNonce,
  );
  const { identityToken, fullName, authorizationCode } = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });

  if (!identityToken) {
    throw new Error('Apple returned no identity token');
  }

  return {
    oauthCredential: new OAuthProvider(APPLE_PROVIDER_ID).credential({
      idToken: identityToken,
      rawNonce,
    }),
    displayName: toDisplayName(fullName),
    authorizationCode,
  };
};

/** Apple accounts in Firebase Auth. Works only on iOS, see signInProviders.ts. */
export class AppleAuthService {
  static async signIn(): Promise<AppleSignInResult> {
    const { oauthCredential, displayName } = await requestAppleCredential();
    const { user } = await signInWithCredential(getFirebaseAuth(), oauthCredential);

    return { firebaseUser: user, displayName };
  }

  /** Signs the same person in again and returns Apple's authorization code. */
  static async reauthenticate(firebaseUser: FirebaseUser): Promise<string | null> {
    const { oauthCredential, authorizationCode } = await requestAppleCredential();

    await reauthenticateWithCredential(firebaseUser, oauthCredential);

    return authorizationCode;
  }
}
