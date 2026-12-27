import { runForAccount } from './accountContext.mts';
import { deleteMarkedAccount, markDeletionAsStarted } from './accountDeletionMark.mts';
import { ACCOUNT_DELETION_STEPS } from './accountDeletionSteps.mts';
import { runInSequence } from './chunks.mts';
import { isPermissionDenied } from './documentLookups.mts';
import { FirestoreBaseController, requireUid, type FirestoreContext } from './FirestoreContext.mts';
import { limitStorageRetries } from './mediaFolder.mts';

/** Two are the normal case: one that deletes, and one that finds nothing left. */
const MAX_ROUNDS = 5;

/**
 * Deletes what a user stored, before the app deletes their login. Afterwards no rule
 * would let anybody delete the rest, so the login goes last.
 *
 * `uid` is the user who confirmed their identity. Everything stops with an
 * AccountChangedError as soon as they are no longer the one who is signed in.
 */
export class FirestoreAccountDeletionController extends FirestoreBaseController {
  constructor(ctx: FirestoreContext) {
    super(ctx);
    limitStorageRetries(ctx.storage);
  }

  /**
   * Marks the deletion as started, then deletes everything but that mark. Safe to
   * repeat from any point. Throws when something could not be deleted, with the code
   * 'unavailable' when there is no connection.
   */
  public deleteAccountData = async (uid: string): Promise<void> =>
    runForAccount(this.ctx, uid, async (accountCtx) => {
      await markDeletionAsStarted(accountCtx, uid);
      await this.deleteUntilNothingIsLeft(accountCtx, uid);
    });

  /** Call it right before deleting the login: nobody could remove the mark after that. */
  public removeDeletionMark = async (uid: string): Promise<void> =>
    runForAccount(this.ctx, uid, (accountCtx) => deleteMarkedAccount(accountCtx, uid));

  /** Call it when the login could not be deleted after all. */
  public restoreDeletionMark = async (uid: string): Promise<void> =>
    runForAccount(this.ctx, uid, (accountCtx) => markDeletionAsStarted(accountCtx, uid));

  /** Others can add something meanwhile, so it ends only after a round that finds nothing. */
  private deleteUntilNothingIsLeft = async (
    accountCtx: FirestoreContext,
    uid: string,
    round = 1,
  ): Promise<void> => {
    const isNothingLeft = await this.runRound(accountCtx, uid, round === MAX_ROUNDS);

    if (isNothingLeft) {
      return;
    }

    if (round === MAX_ROUNDS) {
      throw new Error('New data of this account keeps appearing');
    }

    return this.deleteUntilNothingIsLeft(accountCtx, uid, round + 1);
  };

  /**
   * True when no step found anything. The rules also refuse to change a document that
   * was deleted or hidden a moment ago. The next round then no longer finds it, so
   * only a refusal in the last round is an error.
   */
  private runRound = async (
    accountCtx: FirestoreContext,
    uid: string,
    isLastRound: boolean,
  ): Promise<boolean> => {
    try {
      return await this.runAllSteps(accountCtx, uid);
    } catch (error) {
      if (isLastRound || !isPermissionDenied(error)) {
        throw error;
      }

      return false;
    }
  };

  private runAllSteps = async (accountCtx: FirestoreContext, uid: string): Promise<boolean> => {
    const isDataFoundByStep: boolean[] = [];

    await runInSequence(ACCOUNT_DELETION_STEPS, async (runStep) => {
      requireUid(accountCtx);
      isDataFoundByStep.push(await runStep(accountCtx, uid));
    });

    return !isDataFoundByStep.includes(true);
  };
}

export default FirestoreAccountDeletionController;
