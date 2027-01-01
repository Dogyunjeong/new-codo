import { getWriteQueue, type WriteQueue } from '../../saving/writeQueue'

export const STEP_PRIVACY_SAVE_TIMEOUT_MS = 10_000

/** Every save and undo of a step's privacy waits here for the ones before it. */
export const getStepPrivacyQueue = (stepId: string): WriteQueue => getWriteQueue(`posts/${stepId}`)

/** Resolves once no save or undo of the step's privacy is waiting any more. */
export const waitUntilStepPrivacySettles = (stepId: string): Promise<void> =>
  getStepPrivacyQueue(stepId).waitUntilEmpty()
