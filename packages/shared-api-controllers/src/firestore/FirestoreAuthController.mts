import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { FirestoreBaseController, requireUid } from './FirestoreContext.mts';
import { snapshotToEntity } from './mappers.mts';
import { toSearchKey } from './searchText.mts';
import type { StoredUser } from './types.mts';

export interface EnsureUserInput {
  uid: string;
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
}

const usernameFromEmail = (email: string | null, uid: string): string => {
  if (!email) {
    return `user_${uid.slice(0, 8)}`;
  }

  return email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '_');
};

/**
 * Firestore-backed auth controller.
 *
 * Authentication itself is handled by Firebase Auth on the client; this
 * controller only manages the `users/{uid}` profile document — created on
 * first sign-in (replacing the backend `/api/auth/verify` exchange).
 */
export class FirestoreAuthController extends FirestoreBaseController {
  /**
   * Create the user document if it does not exist yet; return the stored user.
   * Runs as a transaction because the app may call it twice during one sign-in.
   */
  public ensureUser = async (input: EnsureUserInput): Promise<StoredUser> => {
    const userRef = doc(this.ctx.db, 'users', input.uid);

    return runTransaction(this.ctx.db, async (transaction) => {
      const existingUser = snapshotToEntity<StoredUser>(await transaction.get(userRef));

      if (existingUser) {
        return existingUser;
      }

      const now = new Date();
      const username = usernameFromEmail(input.email, input.uid);
      const user: StoredUser = {
        id: input.uid,
        username,
        displayName: input.displayName ?? undefined,
        displayNameLower: toSearchKey(input.displayName ?? username),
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

      transaction.set(userRef, user);
      transaction.set(doc(userRef, 'private', 'account'), { email: input.email, updatedAt: now });

      return user;
    });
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
}

export default FirestoreAuthController;
