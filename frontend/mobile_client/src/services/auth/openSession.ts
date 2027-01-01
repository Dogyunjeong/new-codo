import { AccountDeletionUnfinishedError } from '@base/shared-api-controllers/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { isSignedIn, signOutAccount } from './currentAccount';
import { isSessionEndedError } from './endedSession';
import { loadSignedInUser, toUserWithoutProfile } from './signedInUser';
import { SignInError } from './SignInError';
import {
  forgetStartedDeletion,
  readStartedDeletion,
  rememberStartedDeletion,
} from './startedDeletion';
import type { Session } from './types';

/** This account has no profile any more, so there is none to load and no username to choose. */
const createUnfinishedDeletionSession = (firebaseUser: FirebaseUser): Session => ({
  firebaseUser,
  user: toUserWithoutProfile(firebaseUser),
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
  if ((await readStartedDeletion(firebaseUser.uid)) === 'contentDeleted') {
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

/** Loads what the app needs to know about an account that Firebase has signed in. */
export const openSession = async (firebaseUser: FirebaseUser): Promise<Session> => {
  const session = await loadSessionOrUnfinishedDeletion(firebaseUser).catch(async (error) => {
    // Another device deleted the login or changed its password. Trying again can't help.
    if (isSessionEndedError(error)) {
      await signOutAccount(firebaseUser.uid);
    }

    throw error;
  });

  if (!isSignedIn(firebaseUser.uid)) {
    throw new SignInError('cancelled');
  }

  return session;
};
