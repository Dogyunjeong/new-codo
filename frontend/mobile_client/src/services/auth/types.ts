import type { SignInErrorCode } from './SignInError';

export enum AuthProvider {
  EMAIL = 'email',
  GOOGLE = 'google',
  APPLE = 'apple',
}

export interface AuthUser {
  userId: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  isVerified: boolean;
  provider: 'email' | 'google' | 'apple';
  firebaseUid?: string;
}

/** The signed-in person: the Firebase account together with the Firestore profile. */
export interface SignedInUser extends AuthUser {
  username?: string;
  bio?: string;
}

/** The username typed at sign-up that could not be saved, and why. */
export interface FailedSignUpUsername {
  username: string;
  code: SignInErrorCode;
}

export interface SignUpData {
  email: string;
  password: string;
  displayName: string;
  username: string;
}
