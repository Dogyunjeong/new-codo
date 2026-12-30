import { deleteUser, User as FirebaseUser } from 'firebase/auth';
import { isSignedIn, signOutOfFirebase } from './currentAccount';
import { openSession } from './openSession';
import { clearPendingProfile, NewProfileDetails, rememberPendingProfile } from './pendingProfile';
import { SignInError } from './SignInError';
import type { Session } from './types';

/**
 * Without a profile nobody may stay signed in, so a session that could not be
 * opened runs `undoSignIn`.
 */
const openSessionOrUndo = async (
  firebaseUser: FirebaseUser,
  newProfileDetails: NewProfileDetails,
  undoSignIn: (firebaseUser: FirebaseUser) => Promise<void>,
): Promise<Session> => {
  try {
    await rememberPendingProfile(firebaseUser.uid, newProfileDetails);

    return await openSession(firebaseUser);
  } catch (error) {
    // The person signed out while the profile was loading: nothing to undo.
    if (!isSignedIn(firebaseUser.uid)) {
      throw new SignInError('cancelled', error);
    }

    await undoSignIn(firebaseUser);
    throw error;
  }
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

/** Opens the session of an account that Firebase just signed in. */
export const openSignInSession = (
  firebaseUser: FirebaseUser,
  newProfileDetails: NewProfileDetails = {},
): Promise<Session> => openSessionOrUndo(firebaseUser, newProfileDetails, signOutOfFirebase);

/** Opens the session of an account that was just made with an email and a password. */
export const openSignUpSession = (
  firebaseUser: FirebaseUser,
  newProfileDetails: NewProfileDetails,
): Promise<Session> => openSessionOrUndo(firebaseUser, newProfileDetails, removeNewAccount);
