import { AccountDeletionUnfinishedError } from '@base/shared-api-controllers/firestore';
import { deleteUser, signOut, User as FirebaseUser } from 'firebase/auth';
import { i18next } from '../i18n';
import { AppleAuthService } from './auth/AppleAuthService';
import { BiometricAuthService } from './auth/BiometricAuthService';
import { EmailAuthService } from './auth/EmailAuthService';
import { GoogleAuthService } from './auth/GoogleAuthService';
import {
  clearPendingProfile,
  NewProfileDetails,
  readPendingProfile,
  rememberPendingProfile,
} from './auth/pendingProfile';
import { isLoginGoneError } from './auth/loginExistence';
import { loadSignedInUser, toAuthUser } from './auth/signedInUser';
import { SignInError } from './auth/SignInError';
import {
  forgetStartedDeletion,
  isContentDeleted,
  readStartedDeletion,
  rememberStartedDeletion,
} from './auth/startedDeletion';
import { toSignInError, withSignInErrors } from './auth/toSignInError';
import {
  AuthProvider,
  AuthUser,
  FailedSignUpUsername,
  SignedInUser,
  SignUpData,
} from './auth/types';
import { getFirebaseAuth } from './firebase/firebase.init';
import { SecureStorage } from './storage/SecureStorage';

export interface Session {
  firebaseUser: FirebaseUser;
  user: SignedInUser;
  /** False while `user.username` is still only our suggestion. */
  isUsernameChosen: boolean;
  /** False when only the Firebase account is known, because the profile could not be loaded. */
  isProfileLoaded: boolean;
  failedSignUpUsername: FailedSignUpUsername | null;
  /** True when deleting this account began and did not end. Only finishing it or signing out is left. */
  isDeletionUnfinished: boolean;
}

export const isCurrentAccount = (firebaseUser: FirebaseUser): boolean =>
  getFirebaseAuth().currentUser?.uid === firebaseUser.uid;

const getCurrentAccount = (): FirebaseUser => {
  const { currentUser } = getFirebaseAuth();

  if (!currentUser) {
    throw new Error('Nobody is signed in');
  }

  return currentUser;
};

/** This account has no profile any more, so there is none to load and no username to choose. */
const createUnfinishedDeletionSession = (firebaseUser: FirebaseUser): Session => ({
  firebaseUser,
  user: toAuthUser(firebaseUser),
  isUsernameChosen: true,
  isProfileLoaded: true,
  failedSignUpUsername: null,
  isDeletionUnfinished: true,
});

const loadProfileSession = async (firebaseUser: FirebaseUser): Promise<Session> => {
  const loadedProfile = await loadSignedInUser(firebaseUser);
  // The profile is still whole, so the deletion never reached the server.
  await forgetStartedDeletion(firebaseUser.uid);

  return {
    firebaseUser,
    ...loadedProfile,
    isProfileLoaded: true,
    failedSignUpUsername: null,
    isDeletionUnfinished: false,
  };
};

const loadSessionOrUnfinishedDeletion = async (firebaseUser: FirebaseUser): Promise<Session> => {
  // Only the login is left. Loading the profile now could create a new one.
  if (isContentDeleted(await readStartedDeletion(firebaseUser.uid))) {
    return createUnfinishedDeletionSession(firebaseUser);
  }

  try {
    return await loadProfileSession(firebaseUser);
  } catch (error) {
    if (!(error instanceof AccountDeletionUnfinishedError)) {
      throw error;
    }

    // Started on another device perhaps, so a start without a connection has to know it too.
    await rememberStartedDeletion(firebaseUser.uid, 'started');

    return createUnfinishedDeletionSession(firebaseUser);
  }
};

const signOutOfFirebase = (): Promise<void> => signOut(getFirebaseAuth());

/** Another device deleted the login. Trying again can't help, and Firebase may not have noticed yet. */
const leaveGoneLogin = async (firebaseUser: FirebaseUser): Promise<void> => {
  if (isCurrentAccount(firebaseUser)) {
    await signOutOfFirebase();
  }
};

const openSession = async (firebaseUser: FirebaseUser): Promise<Session> => {
  const session = await loadSessionOrUnfinishedDeletion(firebaseUser).catch(async (error) => {
    if (isLoginGoneError(error)) {
      await leaveGoneLogin(firebaseUser);
    }

    throw error;
  });

  if (!isCurrentAccount(firebaseUser)) {
    throw new SignInError('cancelled');
  }

  return session;
};

/**
 * Removes the account again, so the person can sign up once more with the same
 * email. When that fails too, signing in later creates the profile from the
 * details that are still on the device.
 */
const removeNewAccount = async (firebaseUser: FirebaseUser): Promise<void> => {
  try {
    await deleteUser(firebaseUser);
    await clearPendingProfile(firebaseUser.uid);
  } catch {
    await signOutOfFirebase();
  }
};

/**
 * Opens the session of an account that Firebase just signed in. Without a
 * profile nobody may stay signed in, so a failure runs `undoSignIn`.
 */
const openNewSession = async (
  firebaseUser: FirebaseUser,
  newProfileDetails: NewProfileDetails,
  undoSignIn: (firebaseUser: FirebaseUser) => Promise<void>,
): Promise<Session> => {
  try {
    await rememberPendingProfile(firebaseUser.uid, newProfileDetails);

    return await openSession(firebaseUser);
  } catch (error) {
    // The person signed out while the profile was loading: nothing to undo.
    if (!isCurrentAccount(firebaseUser)) {
      throw new SignInError('cancelled', error);
    }

    await undoSignIn(firebaseUser);
    throw error;
  }
};

const confirmBiometricIfEnabled = async (): Promise<void> => {
  if (!(await BiometricAuthService.isBiometricEnabled())) {
    return;
  }

  // Someone who removed their face or fingerprint from the phone still has the password.
  if (!(await BiometricAuthService.isBiometricAvailable())) {
    return;
  }

  const { errorCode } = await BiometricAuthService.authenticate(
    i18next.t('auth.biometricPrompts.signIn'),
  );

  if (errorCode) {
    throw new SignInError(errorCode);
  }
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

      return openNewSession(firebaseUser, {}, signOutOfFirebase);
    });
  }

  signUpWithEmail({ email, password, displayName, username }: SignUpData): Promise<Session> {
    return withSignInErrors(async () => {
      const firebaseUser = await EmailAuthService.createAccount(email, password);
      const session = await openNewSession(
        firebaseUser,
        { displayName, username },
        removeNewAccount,
      );
      await this.sendFirstVerificationEmail(firebaseUser);

      return session;
    });
  }

  signInWithGoogle(): Promise<Session> {
    return withSignInErrors(async () => {
      const firebaseUser = await GoogleAuthService.signIn();

      return openNewSession(firebaseUser, {}, signOutOfFirebase);
    });
  }

  signInWithApple(): Promise<Session> {
    return withSignInErrors(async () => {
      const { firebaseUser, displayName } = await AppleAuthService.signIn();

      return openNewSession(firebaseUser, { displayName }, signOutOfFirebase);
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
      if (!isCurrentAccount(firebaseUser)) {
        return null;
      }

      console.warn('[AuthService] Profile not loaded:', toSignInError(error).code);

      return {
        firebaseUser,
        user: toAuthUser(firebaseUser),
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

    if (currentUser && toAuthUser(currentUser).provider === AuthProvider.GOOGLE) {
      await GoogleAuthService.forgetChosenAccount();
    }

    await signOutOfFirebase();
    await SecureStorage.clearAll();
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const { currentUser } = getFirebaseAuth();

    if (!currentUser) {
      return null;
    }

    return toAuthUser(currentUser);
  }

  /** Firebase renews its token by itself; this forces it, for example after a change of rights. */
  refreshSession(): Promise<void> {
    return withSignInErrors(async () => {
      await getCurrentAccount().getIdToken(true);
    });
  }

  sendPasswordResetEmail(email: string): Promise<void> {
    return withSignInErrors(() => EmailAuthService.sendPasswordResetEmail(email));
  }

  sendEmailVerification(): Promise<void> {
    return withSignInErrors(() => EmailAuthService.sendVerificationEmail(getCurrentAccount()));
  }

  linkProvider(provider: AuthProvider): Promise<void> {
    return withSignInErrors(async () => {
      const firebaseUser = getCurrentAccount();

      switch (provider) {
        case AuthProvider.GOOGLE:
          return GoogleAuthService.linkAccount(firebaseUser);
        case AuthProvider.APPLE:
          return AppleAuthService.linkAccount(firebaseUser);
        default:
          throw new Error(`Linking ${provider} is not supported`);
      }
    });
  }

  unlinkProvider(provider: AuthProvider): Promise<void> {
    return withSignInErrors(async () => {
      const firebaseUser = getCurrentAccount();

      // Without any provider left nobody could sign in to this account again.
      if (firebaseUser.providerData.length <= 1) {
        throw new Error('Cannot unlink the only way to sign in');
      }

      switch (provider) {
        case AuthProvider.GOOGLE:
          return GoogleAuthService.unlinkAccount(firebaseUser);
        case AuthProvider.APPLE:
          return AppleAuthService.unlinkAccount(firebaseUser);
        case AuthProvider.EMAIL:
          return EmailAuthService.unlinkAccount(firebaseUser);
      }
    });
  }

  /** The account works without it and useAuth() can send it again, so a failure is no sign-up error. */
  private async sendFirstVerificationEmail(firebaseUser: FirebaseUser): Promise<void> {
    if (__DEV__) {
      return;
    }

    await EmailAuthService.sendVerificationEmail(firebaseUser).catch(() => undefined);
  }
}
