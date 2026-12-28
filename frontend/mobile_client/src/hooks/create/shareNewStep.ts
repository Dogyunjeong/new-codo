import { type CreateStepInput, PostService } from '../../services/PostService'
import { failWhenTooSlow } from '../journey/failWhenTooSlow'
import { getWriteQueue } from '../journey/writeQueue'

const SHARE_TIMEOUT_MS = 20_000
const EXTRA_TIMEOUT_PER_PHOTO_MS = 30_000
const REMOVE_TRIES = 5
const FIRST_REMOVE_RETRY_DELAY_MS = 1_000

const getShareTimeoutMs = (photosCount: number): number =>
  SHARE_TIMEOUT_MS + photosCount * EXTRA_TIMEOUT_PER_PHOTO_MS

const wait = (delayMs: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs)
  })

/** Never throws: nobody waits for it any more, except the next try to share the step. */
const removeLateStep = async (
  stepId: string,
  triesLeft = REMOVE_TRIES,
  retryDelayMs = FIRST_REMOVE_RETRY_DELAY_MS
): Promise<void> => {
  try {
    await PostService.getInstance().deleteStep(stepId)
  } catch (error) {
    console.error('[NewStep] Failed to remove a step that was saved too late:', error)

    if (triesLeft <= 1) {
      return
    }

    await wait(retryDelayMs)
    await removeLateStep(stepId, triesLeft - 1, retryDelayMs * 2)
  }
}

/**
 * Saves a new step, or fails when that takes too long, so a stalled connection does not lock the
 * form. The save cannot be stopped then and may still get through. The author was told that it
 * failed, and may have discarded the step or chosen "Only you" since, so a late step is removed.
 *
 * Tries with the same step id wait for each other, so a late one never replaces a newer one.
 */
export const shareNewStep = async (step: CreateStepInput): Promise<void> => {
  let isGivenUp = false

  const saveStep = async () => {
    if (isGivenUp) {
      return
    }

    await PostService.getInstance().createStep(step)

    if (isGivenUp) {
      await removeLateStep(step.stepId)
    }
  }

  try {
    await failWhenTooSlow(
      getWriteQueue(`posts/${step.stepId}`).add(saveStep),
      getShareTimeoutMs(step.localPhotoUris.length)
    )
  } catch (error) {
    isGivenUp = true
    throw error
  }
}
