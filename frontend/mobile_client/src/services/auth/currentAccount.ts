import { signOut } from 'firebase/auth';
import { getFirebaseAuth } from '../firebase/firebase.init';

export const isSignedIn = (userId: string): boolean =>
  getFirebaseAuth().currentUser?.uid === userId;

export const signOutOfFirebase = (): Promise<void> => signOut(getFirebaseAuth());

/** Leaves anybody else signed in: the account may have been switched meanwhile. */
export const signOutAccount = async (userId: string): Promise<void> => {
  if (isSignedIn(userId)) {
    await signOutOfFirebase();
  }
};
