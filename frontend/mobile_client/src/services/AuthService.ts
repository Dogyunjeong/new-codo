import type { User as FirebaseUser } from 'firebase/auth';
import { AppleAuthService } from './auth/AppleAuthService';
import { confirmBiometricIfEnabled } from './auth/confirmBiometricIfEnabled';
import { isSignedIn, signOutOfFirebase } from './auth/currentAccount';
import { EmailAuthService } from './auth/EmailAuthService';
import { GoogleAuthService } from './auth/GoogleAuthService';
import { isLinkedToGoogle } from './auth/linkedProviders';
import { openSignInSession, openSignUpSession } from './auth/openNewSession';
import { openSession } from './auth/openSession';
import { readPendingProfile } from './auth/pendingProfile';
import { toUserWithoutProfile } from './auth/signedInUser';
import { readStartedDeletion } from './auth/startedDeletion';
import { toSignInError, withSignInErrors } from './auth/toSignInError';
import type { Session, SignedInUser, SignUpData } from './auth/types';
import { getFirebaseAuth } from './firebase/firebase.init';
import { SecureStorage } from './storage/SecureStorage';

/** The account works without it, so a failure is no sign-up error. */
const sendFirstVerificationEmail = async (firebaseUser: FirebaseUser): Promise<void> => {
  if (__DEV__) {
    return;
  }

  await EmailAuthService.sendVerificationEmail(firebaseUser).catch(() => undefined);
};

/** Signs people in and out with Firebase Auth. There is no backend of our own. */
export class AuthService {
  private static instance: AuthService;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }

    return AuthService.instance;
  }

  signInWithEmail(email: string, password: string): Promise<Session> {
    return withSignInErrors(async () => {
      await confirmBiometricIfEnabled();
      const firebaseUser = await EmailAuthService.signIn(email, password);

      return openSignInSession(firebaseUser);
    });
  }

  signUpWithEmail({ email, password, displayName, username }: SignUpData): Promise<Session> {
    return withSignInErrors(async () => {
      const firebaseUser = await EmailAuthService.createAccount(email, password);
      const session = await openSignUpSession(firebaseUser, { displayName, username });
      await sendFirstVerificationEmail(firebaseUser);

      return session;
    });
  }

  signInWithGoogle(): Promise<Session> {
    return withSignInErrors(async () => {
      const firebaseUser = await GoogleAuthService.signIn();

      return openSignInSession(firebaseUser);
    });
  }

  signInWithApple(): Promise<Session> {
    return withSignInErrors(async () => {
      const { firebaseUser, displayName } = await AppleAuthService.signIn();

      return openSignInSession(firebaseUser, { displayName });
    });
  }

  /**
   * Opens the session Firebase kept from the last visit. Being offline must not
   * sign anybody out, so without a profile the Firebase account has to do until
   * `loadSession` works. Resolves to null when the person signed out meanwhile.
   */
  async restoreSession(firebaseUser: FirebaseUser): Promise<Session | null> {
    try {
      return await openSession(firebaseUser);
    } catch (error) {
      if (!isSignedIn(firebaseUser.uid)) {
        return null;
      }

      console.warn('[AuthService] Profile not loaded:', toSignInError(error).code);

      return {
        firebaseUser,
        user: toUserWithoutProfile(firebaseUser),
        isUsernameChosen: (await readPendingProfile(firebaseUser.uid)) === null,
        isProfileLoaded: false,
        failedSignUpUsername: null,
        isDeletionUnfinished: (await readStartedDeletion(firebaseUser.uid)) !== null,
      };
    }
  }

  /** Loads the profile for a session that was restored without one. */
  loadSession(firebaseUser: FirebaseUser): Promise<Session> {
    return withSignInErrors(() => openSession(firebaseUser));
  }

  async signOut(): Promise<void> {
    const { currentUser } = getFirebaseAuth();

    if (currentUser && isLinkedToGoogle(currentUser)) {
      await GoogleAuthService.forgetChosenAccount();
    }

    await signOutOfFirebase();
    await SecureStorage.clearOldSession();
  }

  async getCurrentUser(): Promise<SignedInUser | null> {
    const { currentUser } = getFirebaseAuth();

    if (!currentUser) {
      return null;
    }

    return toUserWithoutProfile(currentUser);
  }

  sendPasswordResetEmail(email: string): Promise<void> {
    return withSignInErrors(() => EmailAuthService.sendPasswordResetEmail(email));
  }
}
