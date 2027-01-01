import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { forgetSharingToUndo } from './sharingsToUndo'
import type { StepSharing } from './stepSharing'

const FIRST_RETRY_DELAY_MS = 1_000
/** Shorter than the time limit of a save, so that a save waiting behind this one still gets its turn. */
const LONGEST_RETRY_DELAY_MS = 5_000

/** The messages `postPrivacy` in shared-api-controllers fails with when no retry can help. */
const PERMANENT_ERROR_MESSAGES = [
  'Step not found',
  'Only own steps can be made private or opened',
]

const isPermanentError = (error: unknown) =>
  error instanceof Error && PERMANENT_ERROR_MESSAGES.includes(error.message)

/** Firestore's codes for a write that it turned down, unlike one that could not reach it. */
const REFUSED_ERROR_CODES = ['permission-denied', 'unauthenticated', 'invalid-argument']

const isRefusedError = (error: unknown) => {
  const errorCode = (error as { code?: unknown } | null)?.code

  return typeof errorCode === 'string' && REFUSED_ERROR_CODES.includes(errorCode)
}

const wait = (delayMs: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs)
  })

/**
 * Makes a step private that this try showed to everyone, also takes its words out of the steps
 * that quote it, and keeps trying until both are done, however long the phone is offline. A step
 * that its author shared again since, such as from another phone, stays open.
 * It stops when its author signs out or the server keeps refusing: the note on the device then
 * waits for their next sign-in or the next start of the app.
 */
export const makeStepPrivateAgain = async (
  userId: string,
  sharing: StepSharing,
  retryDelayMs = FIRST_RETRY_DELAY_MS
): Promise<void> => {
  if (getSignedInUserId() !== userId) {
    return
  }

  try {
    await PostService.getInstance().undoStepSharing(sharing.stepId, sharing.sharingId)
  } catch (error) {
    // After a switch of accounts, "not your step" says nothing about the author's own step.
    const isAuthorSignedIn = getSignedInUserId() === userId

    if (isAuthorSignedIn && isRefusedError(error) && retryDelayMs === LONGEST_RETRY_DELAY_MS) {
      return
    }

    if (!isAuthorSignedIn || !isPermanentError(error)) {
      await wait(retryDelayMs)
      return makeStepPrivateAgain(
        userId,
        sharing,
        Math.min(retryDelayMs * 2, LONGEST_RETRY_DELAY_MS)
      )
    }
  }

  await forgetSharingToUndo(userId, sharing)
}
