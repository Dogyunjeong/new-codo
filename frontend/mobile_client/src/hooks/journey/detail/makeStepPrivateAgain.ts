import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { forgetStepToMakePrivate } from './stepsToMakePrivate'

const FIRST_RETRY_DELAY_MS = 1_000
const LONGEST_RETRY_DELAY_MS = 30_000

/** The messages `postPrivacy` in shared-api-controllers fails with when no retry can help. */
const PERMANENT_ERROR_MESSAGES = [
  'Step not found',
  'Only own steps can be made private or opened',
]

const isPermanentError = (error: unknown) =>
  error instanceof Error && PERMANENT_ERROR_MESSAGES.includes(error.message)

const wait = (delayMs: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs)
  })

/**
 * Makes a step private and keeps trying until it is, however long the phone is offline.
 * It stops when its author signs out: the note on the device then waits for their next sign-in.
 */
export const makeStepPrivateAgain = async (
  userId: string,
  stepId: string,
  retryDelayMs = FIRST_RETRY_DELAY_MS
): Promise<void> => {
  if (getSignedInUserId() !== userId) {
    return
  }

  try {
    await PostService.getInstance().setStepPrivate(stepId, true)
  } catch (error) {
    // After a switch of accounts, "not your step" says nothing about the author's own step.
    const isAuthorSignedIn = getSignedInUserId() === userId

    if (!isAuthorSignedIn || !isPermanentError(error)) {
      await wait(retryDelayMs)
      return makeStepPrivateAgain(
        userId,
        stepId,
        Math.min(retryDelayMs * 2, LONGEST_RETRY_DELAY_MS)
      )
    }
  }

  await forgetStepToMakePrivate(userId, stepId)
}
