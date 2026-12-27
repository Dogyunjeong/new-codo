import { doc, getDoc } from 'firebase/firestore';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { toSearchKey } from './searchText.mts';
import type { StoredUser, UsernameCheck } from './types.mts';
import { UsernameError } from './usernameErrors.mts';
import { findFreeUsername } from './usernameGenerator.mts';
import {
  getHeldReservationRef,
  getReservationOwnerId,
  getReservationRef,
  runReservationTransaction,
  type UsernameReservation,
} from './usernameReservations.mts';
import { findUsernameProblem, normalizeUsername } from './usernameText.mts';

/** Suggesting, checking and choosing the unique username of a user. */
export class FirestoreUsernameController extends FirestoreBaseController {
  /** A made-up name that is free now. It is not held until it is chosen. */
  public suggestUsername = (): Promise<string> =>
    findFreeUsername(async (username) => {
      const reservation = await getDoc(getReservationRef(this.ctx, username));
      return reservation.exists();
    });

  /** Works signed out too. */
  public checkUsername = async (text: string): Promise<UsernameCheck> => {
    const username = normalizeUsername(text);
    const problem = findUsernameProblem(username);

    if (problem) {
      return { username, status: problem };
    }

    const uid = this.ctx.getCurrentUid();
    const ownerId = getReservationOwnerId(await getDoc(getReservationRef(this.ctx, username)));

    if (ownerId) {
      return { username, status: ownerId === uid ? 'own' : 'taken' };
    }

    const isOwnUnreservedName = uid !== null && (await this.isUsernameOf(uid, username));
    return { username, status: isOwnUnreservedName ? 'own' : 'available' };
  };

  /**
   * Gives the signed-in user this username and frees their old one. Also call it
   * when they keep the name they have, which marks it as chosen. Returns the name
   * as it is stored. Throws a UsernameError when it is taken, reserved or invalid.
   */
  public chooseUsername = async (text: string): Promise<string> => {
    const uid = requireUid(this.ctx);
    const username = normalizeUsername(text);
    const problem = findUsernameProblem(username);

    if (problem) {
      throw new UsernameError(problem);
    }

    const userRef = doc(this.ctx.db, 'users', uid);
    const reservationRef = getReservationRef(this.ctx, username);

    await runReservationTransaction(this.ctx, async (transaction) => {
      const [userSnapshot, reservation] = await Promise.all([
        transaction.get(userRef),
        transaction.get(reservationRef),
      ]);
      const user = snapshotToEntity<StoredUser>(userSnapshot);
      const ownerId = getReservationOwnerId(reservation);

      if (!user) {
        throw new Error('Profile not found');
      }

      if (ownerId && ownerId !== uid) {
        throw new UsernameError('taken');
      }

      const oldReservationRef =
        user.username === username
          ? null
          : await getHeldReservationRef(this.ctx, transaction, uid, user.username);
      const now = new Date();

      if (oldReservationRef) {
        transaction.delete(oldReservationRef);
      }

      if (!ownerId) {
        const newReservation: UsernameReservation = { userId: uid, createdAt: now };
        transaction.set(reservationRef, newReservation);
      }

      transaction.update(userRef, {
        username,
        isUsernameChosen: true,
        // People without a display name are shown and found by their username.
        displayNameLower: toSearchKey(user.displayName || username),
        updatedAt: now,
      });
    });

    return username;
  };

  /** Users from before unique usernames may have a name they never reserved. */
  private isUsernameOf = async (uid: string, username: string): Promise<boolean> => {
    const user = await getDoc(doc(this.ctx.db, 'users', uid));
    return user.data()?.username === username;
  };
}

export default FirestoreUsernameController;
