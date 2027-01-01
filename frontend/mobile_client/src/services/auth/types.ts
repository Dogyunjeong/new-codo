import type { User as FirebaseUser } from 'firebase/auth';
import type { SignInErrorCode } from './SignInError';

/** The signed-in person: the Firebase account together with the Firestore profile. */
export interface SignedInUser {
  userId: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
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
