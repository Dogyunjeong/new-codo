import { doc, type DocumentReference, type DocumentSnapshot } from 'firebase/firestore';
import type { FirestoreContext } from './FirestoreContext.mts';
import { deleteDocuments, runSignedInTransaction } from './onlineWrites.mts';
import type { StoredAccount } from './types.mts';

// The mark is the field `deletionStartedAt` in the private account. It outlives the
// profile, so no sign-in can create a new profile while the old data is being deleted.

export const getAccountRef = (ctx: FirestoreContext, uid: string): DocumentReference =>
  doc(ctx.db, 'users', uid, 'private', 'account');

export const isDeletionStarted = (account: DocumentSnapshot): boolean =>
  (account.data() as StoredAccount | undefined)?.deletionStartedAt !== undefined;

/** Keeps the date of the first time. */
export const markDeletionAsStarted = async (ctx: FirestoreContext, uid: string): Promise<void> => {
  const accountRef = getAccountRef(ctx, uid);

  await runSignedInTransaction(ctx, async (transaction) => {
    const account = await transaction.get(accountRef);

    if (isDeletionStarted(account)) {
      return;
    }

    const mark: StoredAccount = { deletionStartedAt: new Date() };
    transaction.set(accountRef, mark, { merge: true });
  });
};

/** Deletes the whole private account, which is the last document of a deleted account. */
export const deleteMarkedAccount = (ctx: FirestoreContext, uid: string): Promise<void> =>
  deleteDocuments(ctx, [getAccountRef(ctx, uid)]);
