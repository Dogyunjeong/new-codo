import {
  doc,
  runTransaction,
  type DocumentReference,
  type DocumentSnapshot,
  type Transaction,
} from 'firebase/firestore';
import { isPermissionDenied } from './documentLookups.mts';
import type { FirestoreContext } from './FirestoreContext.mts';
import { isUsernameValid } from './usernameText.mts';

/** Stored as usernames/{username}, which is what makes a username unique. */
export interface UsernameReservation {
  userId: string;
  createdAt: Date;
}

export const getReservationRef = (ctx: FirestoreContext, username: string): DocumentReference =>
  doc(ctx.db, 'usernames', username);

/** Null when nobody reserved the username. */
export const getReservationOwnerId = (reservation: DocumentSnapshot): string | null =>
  reservation.data()?.userId ?? null;

/**
 * When somebody else reserves the same name first, the rules refuse this write
 * and the SDK does not try again. The second run then sees the name as taken. A
 * refusal for any other reason comes back in the second run and is thrown.
 */
export const runReservationTransaction = async <T,>(
  ctx: FirestoreContext,
  update: (transaction: Transaction) => Promise<T>,
): Promise<T> => {
  try {
    return await runTransaction(ctx.db, update);
  } catch (error) {
    if (!isPermissionDenied(error)) {
      throw error;
    }

    return runTransaction(ctx.db, update);
  }
};

/**
 * The reservation to delete when a user gives up this name. Null when they hold
 * none: names from before unique usernames can be missing, invalid or shared.
 */
export const getHeldReservationRef = async (
  ctx: FirestoreContext,
  transaction: Transaction,
  uid: string,
  username: string | undefined,
): Promise<DocumentReference | null> => {
  if (!username || !isUsernameValid(username)) {
    return null;
  }

  const reservationRef = getReservationRef(ctx, username);
  const ownerId = getReservationOwnerId(await transaction.get(reservationRef));
  return ownerId === uid ? reservationRef : null;
};
