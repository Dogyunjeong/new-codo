import { FirestoreBaseController } from './FirestoreContext.mts';
import { saveStepReport } from './stepReports.mts';
import type { ReportReason, UserSummary } from './types.mts';
import { addBlock, fetchBlockedUsers, removeBlock } from './userBlocks.mts';

/**
 * Reporting steps and blocking people.
 *
 * Layout:
 *  - reports/{reporterId}_{stepId}
 *  - blocks/{blockerId}_{blockedId}
 */
export class FirestoreSafetyController extends FirestoreBaseController {
  /** Safe to repeat: the first report of a step stays as it is. */
  public reportStep = async (stepId: string, reason: ReportReason): Promise<void> =>
    saveStepReport(this.ctx, stepId, reason);

  /** Also ends the follows between the two, both ways. Safe to repeat. */
  public blockUser = async (userId: string): Promise<void> => addBlock(this.ctx, userId);

  /** Follows that the block ended do not come back. Safe to repeat. */
  public unblockUser = async (userId: string): Promise<void> => removeBlock(this.ctx, userId);

  /** Last blocked first. Leaves out people who deleted their account. */
  public getBlockedUsers = async (): Promise<UserSummary[]> => fetchBlockedUsers(this.ctx);
}

export default FirestoreSafetyController;
