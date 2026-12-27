import { PostService } from '../../../services/PostService'
import { failWhenTooSlow } from '../failWhenTooSlow'
import { getWriteQueue } from '../writeQueue'

const SAVE_TIMEOUT_MS = 10_000

/**
 * A save that takes too long counts as failed, but may still arrive. So after a
 * failure the opposite is written, and the step ends up as the screen shows it.
 * The queue makes that undo wait for the late save, and a next try for the undo.
 */
export const saveStepSaved = async (stepId: string, isSaved: boolean): Promise<void> => {
  const writeQueue = getWriteQueue(`savedSteps/${stepId}`)
  const writeStepSaved = (isSavedNow: boolean) =>
    writeQueue.add(() => PostService.getInstance().setStepSaved(stepId, isSavedNow))

  try {
    await failWhenTooSlow(writeStepSaved(isSaved), SAVE_TIMEOUT_MS)
  } catch (error) {
    writeStepSaved(!isSaved).catch(() => undefined)
    throw error
  }
}
