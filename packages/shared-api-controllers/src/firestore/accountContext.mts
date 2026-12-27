import { AccountChangedError } from './accountDeletionErrors.mts';
import { requireUid, type FirestoreContext } from './FirestoreContext.mts';

/** Asking this context who is signed in throws, unless it is this user. */
const limitToAccount = (ctx: FirestoreContext, uid: string): FirestoreContext => ({
  ...ctx,
  getCurrentUid: () => {
    if (ctx.getCurrentUid() !== uid) {
      throw new AccountChangedError();
    }

    return uid;
  },
});

/**
 * Work on the account of one user, and only while they are signed in. Another tab can
 * switch the app to another account at any moment. From then on `requireUid` throws an
 * AccountChangedError with the context that `work` gets, and every write calls it right
 * before it saves. The same goes for someone who signed out.
 */
export const runForAccount = async (
  ctx: FirestoreContext,
  uid: string,
  work: (accountCtx: FirestoreContext) => Promise<void>,
): Promise<void> => {
  const accountCtx = limitToAccount(ctx, uid);
  requireUid(accountCtx);

  try {
    await work(accountCtx);
  } catch (error) {
    // After a switch the rules refuse the rest, and the switch is the real reason.
    requireUid(accountCtx);
    throw error;
  }
};
