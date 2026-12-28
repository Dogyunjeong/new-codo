import { PostService } from '../../../services/PostService'
import { failWhenTooSlow } from '../failWhenTooSlow'
import { getWriteQueue } from '../writeQueue'

const SAVE_TIMEOUT_MS = 10_000
const RETRY_DELAYS_MS = [1_000, 3_000]

const getStepWriteQueue = (stepId: string) => getWriteQueue(`posts/${stepId}`)

const writePrivacy = (stepId: string, isPrivate: boolean): Promise<void> =>
  PostService.getInstance().setStepPrivate(stepId, isPrivate)

const wait = (delayMs: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs)
  })

const writePrivateWithRetries = async (stepId: string, retryDelaysMs = RETRY_DELAYS_MS): Promise<void> => {
  try {
    await writePrivacy(stepId, true)
  } catch (error) {
    const [nextDelayMs, ...laterDelaysMs] = retryDelaysMs

    if (nextDelayMs === undefined) {
      throw error
    }

    await wait(nextDelayMs)
    await writePrivateWithRetries(stepId, laterDelaysMs)
  }
}

const saveInTurn = (stepId: string, isPrivate: boolean): Promise<void> =>
  failWhenTooSlow(
    getStepWriteQueue(stepId).add(() => writePrivacy(stepId, isPrivate)),
    SAVE_TIMEOUT_MS
  )

/** A late write may still arrive. It leaves the step private, which is safe, so nothing undoes it. */
const makeStepPrivate = (stepId: string): Promise<void> => saveInTurn(stepId, true)

const showStepToEveryone = async (stepId: string): Promise<void> => {
  try {
    await saveInTurn(stepId, false)
  } catch (error) {
    // The write may still arrive, so make the step private again after it.
    getStepWriteQueue(stepId)
      .add(() => writePrivateWithRetries(stepId))
      .catch(() => undefined)

    throw error
  }
}

/** Saves who can see a step. When it fails, the step ends up private rather than public. */
export const saveStepPrivate = (stepId: string, isPrivate: boolean): Promise<void> => {
  if (isPrivate) {
    return makeStepPrivate(stepId)
  }

  return showStepToEveryone(stepId)
}

/** Resolves once no save or undo of the step's privacy is waiting any more. */
export const waitUntilStepPrivacySettles = (stepId: string): Promise<void> =>
  getStepWriteQueue(stepId).waitUntilEmpty()
