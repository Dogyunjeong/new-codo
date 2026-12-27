import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  linkWithCredential,
  linkWithPopup,
  OAuthCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  unlink,
  User as FirebaseUser,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { getOAuthConfig } from '../../config/firebase.config';
import { getFirebaseAuth } from '../firebase/firebase.init';
import { SignInError } from './SignInError';

/** Loaded only when needed: importing the module crashes a build without its native part. */
const loadConfiguredGoogleSignin = async () => {
  const { GoogleSignin } = await import('@react-native-google-signin/google-signin');
  const { googleWebClientId, googleIosClientId } = getOAuthConfig();

  GoogleSignin.configure({ webClientId: googleWebClientId, iosClientId: googleIosClientId });

  return GoogleSignin;
};

/** Shows Google's account dialog on iOS and Android. */
const requestGoogleCredentialOnPhone = async (): Promise<OAuthCredential> => {
  const GoogleSignin = await loadConfiguredGoogleSignin();
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();

  if (response.type === 'cancelled') {
    throw new SignInError('cancelled');
  }

  if (!response.data.idToken) {
    throw new Error('Google returned no ID token');
  }

  return GoogleAuthProvider.credential(response.data.idToken);
};

const signInOnPhone = async (): Promise<FirebaseUser> => {
  const credential = await requestGoogleCredentialOnPhone();
  const { user } = await signInWithCredential(getFirebaseAuth(), credential);

  return user;
};

// The app sets up Firebase Auth without a popup resolver, so the web functions hand it over.
const signInOnWeb = async (): Promise<FirebaseUser> => {
  const { user } = await signInWithPopup(
    getFirebaseAuth(),
    new GoogleAuthProvider(),
    browserPopupRedirectResolver,
  );

  return user;
};

const linkOnPhone = async (firebaseUser: FirebaseUser): Promise<void> => {
  const credential = await requestGoogleCredentialOnPhone();

  await linkWithCredential(firebaseUser, credential);
};

const linkOnWeb = async (firebaseUser: FirebaseUser): Promise<void> => {
  await linkWithPopup(firebaseUser, new GoogleAuthProvider(), browserPopupRedirectResolver);
};

const signOutOnPhone = async (): Promise<void> => {
  const GoogleSignin = await loadConfiguredGoogleSignin();

  await GoogleSignin.signOut();
};

const reauthenticateOnPhone = async (firebaseUser: FirebaseUser): Promise<void> => {
  // Without this the phone may reuse the account of the last try, also when it was the wrong one.
  await signOutOnPhone().catch(() => undefined);
  const credential = await requestGoogleCredentialOnPhone();

  await reauthenticateWithCredential(firebaseUser, credential);
};

const reauthenticateOnWeb = async (firebaseUser: FirebaseUser): Promise<void> => {
  await reauthenticateWithPopup(
    firebaseUser,
    new GoogleAuthProvider(),
    browserPopupRedirectResolver,
  );
};

/**
 * Google accounts in Firebase Auth.
 *
 * The platforms differ because Firebase can open Google's popup only in a
 * browser. Phones need the native Google module, which returns a credential.
 */
export class GoogleAuthService {
  static signIn(): Promise<FirebaseUser> {
    if (Platform.OS === 'web') {
      return signInOnWeb();
    }

    return signInOnPhone();
  }

  /** Signs the same person in again, to prove who is holding the device. */
  static reauthenticate(firebaseUser: FirebaseUser): Promise<void> {
    if (Platform.OS === 'web') {
      return reauthenticateOnWeb(firebaseUser);
    }

    return reauthenticateOnPhone(firebaseUser);
  }

  static linkAccount(firebaseUser: FirebaseUser): Promise<void> {
    if (Platform.OS === 'web') {
      return linkOnWeb(firebaseUser);
    }

    return linkOnPhone(firebaseUser);
  }

  static async unlinkAccount(firebaseUser: FirebaseUser): Promise<void> {
    await unlink(firebaseUser, GoogleAuthProvider.PROVIDER_ID);
    await GoogleAuthService.forgetChosenAccount();
  }

  /**
   * Makes a phone ask for the Google account again next time. Browsers keep no
   * choice for us. A failure must not stop the person from signing out.
   */
  static async forgetChosenAccount(): Promise<void> {
    if (Platform.OS === 'web') {
      return;
    }

    await signOutOnPhone().catch(() => undefined);
  }
}
