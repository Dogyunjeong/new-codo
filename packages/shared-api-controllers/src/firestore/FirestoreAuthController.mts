import { doc, getDoc, runTransaction, type Transaction } from 'firebase/firestore';
import { AccountDeletionUnfinishedError } from './accountDeletionErrors.mts';
import { getAccountRef, isDeletionStarted } from './accountDeletionMark.mts';
import {
  FirestoreBaseController,
  requireUid,
  type FirestoreContext,
} from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { toSearchKey } from './searchText.mts';
import type { StoredAccount, StoredUser } from './types.mts';
import { findFreeUsername, type RandomSource } from './usernameGenerator.mts';
import {
  getReservationRef,
  runReservationTransaction,
  type UsernameReservation,
} from './usernameReservations.mts';

export interface EnsureUserInput {
  uid: string;
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
  /**
   * Fails when the login itself is gone. After it was deleted on another device, its
   * token still works here for up to an hour. Awaited only before a profile is made.
   */
  assertLoginExists?: () => Promise<void>;
}

/**
 * Firestore-backed auth controller.
 *
 * Authentication itself is handled by Firebase Auth on the client; this
 * controller only manages the `users/{uid}` profile document — created on
 * first sign-in (replacing the backend `/api/auth/verify` exchange).
 */
export class FirestoreAuthController extends FirestoreBaseController {
  /** `random` decides which username a new user gets. */
  constructor(
    ctx: FirestoreContext,
    private readonly random: RandomSource = Math.random,
  ) {
    super(ctx);
  }

  /**
   * Create the user document if it does not exist yet; return the stored user.
   * A new user gets a made-up username, to keep or change later.
   *
   * Throws an AccountDeletionUnfinishedError once deleting the account has begun,
   * with or without a user document, so no new profile is made on top of old data.
   */
  public ensureUser = async (input: EnsureUserInput): Promise<StoredUser> => {
    const existingUser = await runTransaction(this.ctx.db, (transaction) =>
      this.readUser(transaction, input.uid),
    );

    if (existingUser) {
      return existingUser;
    }

    // Not inside a transaction: when it fails with a code that Firestore does not know,
    // like those of Firebase Auth, the SDK never settles that transaction.
    await input.assertLoginExists?.();

    return runReservationTransaction(this.ctx, (transaction) =>
      this.readOrCreateUser(transaction, input),
    );
  };

  public getCurrentUser = async (): Promise<StoredUser | null> => {
    const uid = this.ctx.getCurrentUid();

    if (!uid) {
      return null;
    }

    const snap = await getDoc(doc(this.ctx.db, 'users', uid));
    return snapshotToEntity<StoredUser>(snap);
  };

  public verifyToken = async (): Promise<{ valid: boolean }> => ({
    valid: this.ctx.getCurrentUid() !== null,
  });

  // Logout is handled by Firebase Auth signOut in the app; nothing to do here.
  public logout = async (): Promise<{ success: boolean }> => ({ success: true });

  public getCurrentUid = (): string => requireUid(this.ctx);

  /** Null when the user has no profile yet. */
  private readUser = async (transaction: Transaction, uid: string): Promise<StoredUser | null> => {
    const [user, account] = await Promise.all([
      transaction.get(doc(this.ctx.db, 'users', uid)),
      transaction.get(getAccountRef(this.ctx, uid)),
    ]);

    if (isDeletionStarted(account)) {
      throw new AccountDeletionUnfinishedError();
    }

    return snapshotToEntity<StoredUser>(user);
  };

  /** Reads once more, because the app may ask for the same new user twice during one sign-in. */
  private readOrCreateUser = async (
    transaction: Transaction,
    input: EnsureUserInput,
  ): Promise<StoredUser> => {
    const existingUser = await this.readUser(transaction, input.uid);

    if (existingUser) {
      return existingUser;
    }

    const now = new Date();
    const username = await findFreeUsername(async (candidate) => {
      const reservation = await transaction.get(getReservationRef(this.ctx, candidate));
      return reservation.exists();
    }, this.random);
    const reservation: UsernameReservation = { userId: input.uid, createdAt: now };
    const account: StoredAccount = { email: input.email, updatedAt: now };
    const user: StoredUser = {
      id: input.uid,
      username,
      isUsernameChosen: false,
      displayName: input.displayName ?? undefined,
      displayNameLower: toSearchKey(input.displayName || username),
      avatarUrl: input.photoURL ?? undefined,
      interests: [],
      isPrivate: false,
      followersCount: 0,
      followingCount: 0,
      journeysCount: 0,
      stepsCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    transaction.set(doc(this.ctx.db, 'users', input.uid), user);
    transaction.set(getReservationRef(this.ctx, username), reservation);
    transaction.set(getAccountRef(this.ctx, input.uid), account);

    return user;
  };
}

export default FirestoreAuthController;
