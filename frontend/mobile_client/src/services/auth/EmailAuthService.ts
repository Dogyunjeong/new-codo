import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  unlink,
  User as FirebaseUser,
} from 'firebase/auth';
import { VALIDATION_RULES } from '../../config/app.config';
import { getFirebaseAuth } from '../firebase/firebase.init';
import { SignInError } from './SignInError';
import { readErrorCode } from './toSignInError';

/**
 * Where the links in our emails lead afterwards. Left out in development,
 * because Firebase refuses addresses that are not on its list of domains.
 */
const getEmailLinkSettings = (url: string) => {
  if (__DEV__) {
    return undefined;
  }

  return { url, handleCodeInApp: false };
};

const assertEmailFormat = (email: string): void => {
  if (!VALIDATION_RULES.EMAIL_REGEX.test(email)) {
    throw new SignInError('invalidEmail');
  }
};

const assertPasswordLength = (password: string): void => {
  if (password.length < VALIDATION_RULES.PASSWORD_MIN_LENGTH) {
    throw new SignInError('weakPassword');
  }
};

/** An answer that would tell a stranger whether this email has an account. */
const doesErrorRevealAccount = (error: unknown): boolean => {
  const errorCode = readErrorCode(error);

  return errorCode === 'auth/user-not-found' || errorCode === 'auth/user-disabled';
};

/** Email and password accounts in Firebase Auth. */
export class EmailAuthService {
  static async createAccount(email: string, password: string): Promise<FirebaseUser> {
    assertEmailFormat(email);
    assertPasswordLength(password);

    const { user } = await createUserWithEmailAndPassword(getFirebaseAuth(), email, password);

    return user;
  }

  static async signIn(email: string, password: string): Promise<FirebaseUser> {
    assertEmailFormat(email);

    const { user } = await signInWithEmailAndPassword(getFirebaseAuth(), email, password);

    return user;
  }

  /** Signs the same person in again, to prove who is holding the device. */
  static async reauthenticate(firebaseUser: FirebaseUser, password: string): Promise<void> {
    const credential = EmailAuthProvider.credential(firebaseUser.email ?? '', password);

    await reauthenticateWithCredential(firebaseUser, credential);
  }

  /** Resolves normally for an unknown email, so it does not reveal who has an account. */
  static async sendPasswordResetEmail(email: string): Promise<void> {
    assertEmailFormat(email);

    try {
      await sendPasswordResetEmail(
        getFirebaseAuth(),
        email,
        getEmailLinkSettings('https://ziririt.com/auth/action'),
      );
    } catch (error) {
      if (doesErrorRevealAccount(error)) {
        return;
      }

      throw error;
    }
  }

  static async sendVerificationEmail(firebaseUser: FirebaseUser): Promise<void> {
    await sendEmailVerification(
      firebaseUser,
      getEmailLinkSettings('https://ziririt.com/auth/verify-success'),
    );
  }

  static async unlinkAccount(firebaseUser: FirebaseUser): Promise<void> {
    await unlink(firebaseUser, EmailAuthProvider.PROVIDER_ID);
  }
}
