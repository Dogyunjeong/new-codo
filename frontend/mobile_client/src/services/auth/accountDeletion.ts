import { deleteUser, signOut, User as FirebaseUser } from 'firebase/auth';
import { ApiClientManager } from '../api/ApiClientManager';
import { getFirebaseAuth } from '../firebase/firebase.init';
import { AccountDeletionError, FailedDeletionStep } from './AccountDeletionError';
import { ConfirmedIdentity, isLinkedToApple } from './identityConfirmation';
import { checkLoginExistence } from './loginExistence';
import { revokeAppleAccess } from './revokeAppleAccess';
import { SignInError } from './SignInError';
import { readStartedDeletion, rememberStartedDeletion } from './startedDeletion';

export interface DeletedAccount {
  /** Apple may still list the app, so the person has to remove it there. */
  isAppleAccessLeft: boolean;
}

/**
 * - `exists`: nothing changed.
 * - `deleted`: an earlier try deleted the login, only its answer was lost.
 * - `signedOut`: the session has ended, and we can't tell why.
 */
export type LoginAfterFailedIdentity = 'exists' | 'deleted' | 'signedOut';

const getDeletionController = () => ApiClientManager.getInstance().accountDeletionController;

const isSignedIn = (userId: string): boolean => getFirebaseAuth().currentUser?.uid === userId;

/** Another browser tab can switch to another account at any time, which must never be deleted instead. */
const getConfirmedAccount = (userId: string): FirebaseUser => {
  const { currentUser } = getFirebaseAuth();

  if (currentUser?.uid !== userId) {
    throw new SignInError('accountChanged');
  }

  return currentUser;
};

const toAccountDeletionError = (
  failedStep: FailedDeletionStep,
  userId: string,
  error: unknown,
): AccountDeletionError => {
  // A switched account shows up as all kinds of errors, such as a refused write.
  if (!isSignedIn(userId)) {
    return new AccountDeletionError(failedStep, new SignInError('accountChanged', error));
  }

  return new AccountDeletionError(failedStep, error);
};

const startDeletion = (userId: string): FirebaseUser => {
  try {
    return getConfirmedAccount(userId);
  } catch (error) {
    throw toAccountDeletionError('start', userId, error);
  }
};

/** Returns whether Apple still lists the app. That must not keep anybody from deleting their account. */
const takeBackAppleAccess = async (
  firebaseUser: FirebaseUser,
  { appleAuthorizationCode }: ConfirmedIdentity,
): Promise<boolean> => {
  if (!isLinkedToApple(firebaseUser)) {
    return false;
  }

  // Someone who also has a password confirmed with that, and Apple gave no code.
  if (!appleAuthorizationCode) {
    return true;
  }

  try {
    await revokeAppleAccess(firebaseUser, appleAuthorizationCode);

    return false;
  } catch (error) {
    console.warn('[AccountDeletion] Apple access not revoked:', error);

    return true;
  }
};

const deleteContent = async (userId: string): Promise<void> => {
  await rememberStartedDeletion(userId, 'started');

  try {
    await getDeletionController().deleteAccountData(userId);
  } catch (error) {
    throw toAccountDeletionError('content', userId, error);
  }

  await rememberStartedDeletion(userId, 'contentDeleted');
};

/** Puts the mark back for the next try. Without a connection only this device knows it, see startedDeletion.ts. */
const keepDeletionUnfinished = async (userId: string): Promise<void> => {
  try {
    await getDeletionController().restoreDeletionMark(userId);
  } catch (error) {
    console.warn('[AccountDeletion] Mark not restored:', error);
  }
};

/** Firebase signs out by itself for most reasons, but not for all. */
const signOutGoneLogin = async (userId: string): Promise<void> => {
  if (isSignedIn(userId)) {
    await signOut(getFirebaseAuth());
  }
};

/** Nobody could remove the mark once the login is gone. */
const removeDeletionMark = async (userId: string): Promise<void> => {
  try {
    await getDeletionController().removeDeletionMark(userId);
  } catch (error) {
    await keepDeletionUnfinished(userId);
    throw toAccountDeletionError('login', userId, error);
  }
};

const deleteLogin = async (firebaseUser: FirebaseUser): Promise<void> => {
  const userId = firebaseUser.uid;
  await rememberStartedDeletion(userId, 'loginDeletionSent');

  try {
    await deleteUser(getConfirmedAccount(userId));
  } catch (error) {
    const loginExistence = await checkLoginExistence(firebaseUser);

    // It worked, only the answer was lost.
    if (loginExistence === 'gone') {
      await signOutGoneLogin(userId);
      return;
    }

    if (loginExistence === 'exists') {
      await rememberStartedDeletion(userId, 'contentDeleted');
    }

    await keepDeletionUnfinished(userId);
    throw toAccountDeletionError('login', userId, error);
  }
};

/**
 * Deletes everything the person stored and then the login, which signs them
 * out. Firebase wants a recent sign-in for it, so `confirmIdentity` comes first.
 * Only the account of that confirmed identity is ever touched.
 */
export const deleteAccountForGood = async (
  confirmedIdentity: ConfirmedIdentity,
): Promise<DeletedAccount> => {
  const { userId } = confirmedIdentity;
  const firebaseUser = startDeletion(userId);
  const isAppleAccessLeft = await takeBackAppleAccess(firebaseUser, confirmedIdentity);
  await deleteContent(userId);
  await removeDeletionMark(userId);
  await deleteLogin(firebaseUser);

  return { isAppleAccessLeft };
};

/** A deleted login can't confirm anything any more, which looks like a wrong password. */
export const checkLoginAfterFailedIdentity = async (
  firebaseUser: FirebaseUser,
): Promise<LoginAfterFailedIdentity> => {
  if ((await checkLoginExistence(firebaseUser)) !== 'gone') {
    return 'exists';
  }

  if ((await readStartedDeletion(firebaseUser.uid)) === 'loginDeletionSent') {
    return 'deleted';
  }

  return 'signedOut';
};
