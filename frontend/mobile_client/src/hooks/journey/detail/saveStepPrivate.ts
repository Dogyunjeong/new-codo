import { QuotesNotRemovedError } from '@base/shared-api-controllers/firestore'
import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { failWhenTooSlow } from '../failWhenTooSlow'
import { getWriteQueue } from '../writeQueue'
import { makeStepPrivateAgain } from './makeStepPrivateAgain'
import {
  forgetSharingToUndo,
  getSharingsToUndo,
  isSharingToUndo,
  rememberSharingToUndo,
  type StepSharing,
} from './sharingsToUndo'

const SAVE_TIMEOUT_MS = 10_000

interface SharingAttempt {
  /** The author was told that it failed. */
  isGivenUp: boolean
  /** From here on the step can be public on the server, whatever the answer was. */
  isWriteStarted: boolean
}

const getStepWriteQueue = (stepId: string) => getWriteQueue(`posts/${stepId}`)

const createSharing = (stepId: string): StepSharing => ({
  stepId,
  sharingId: PostService.getInstance().createSharingId(),
})

/**
 * The step is private, but its words are still in steps of others. The note names a try that
 * never happened, so if the author shares the step again meanwhile, it stays open.
 */
const removeQuotesLater = async (stepId: string): Promise<void> => {
  const userId = getSignedInUserId()

  if (!userId) {
    return
  }

  const sharing = createSharing(stepId)
  await rememberSharingToUndo(userId, sharing).catch(() => undefined)
  getStepWriteQueue(stepId)
    .add(() => makeStepPrivateAgain(userId, sharing))
    .catch(() => undefined)
}

const writePrivate = async (stepId: string): Promise<void> => {
  try {
    await PostService.getInstance().setStepPrivate(stepId, true)
  } catch (error) {
    if (!(error instanceof QuotesNotRemovedError)) {
      throw error
    }

    await removeQuotesLater(stepId)
  }
}

/** A late write may still arrive. It leaves the step private, which is safe, so nothing undoes it. */
const makeStepPrivate = (stepId: string): Promise<void> =>
  failWhenTooSlow(
    getStepWriteQueue(stepId).add(() => writePrivate(stepId)),
    SAVE_TIMEOUT_MS
  )

const shareStep = async (
  userId: string,
  sharing: StepSharing,
  attempt: SharingAttempt
): Promise<void> => {
  // Its turn can come after the time is up, and then the author no longer expects it.
  if (attempt.isGivenUp) {
    return
  }

  await rememberSharingToUndo(userId, sharing)

  if (attempt.isGivenUp) {
    await forgetSharingToUndo(userId, sharing)
    return
  }

  attempt.isWriteStarted = true
  await PostService.getInstance().setStepPrivate(sharing.stepId, false, sharing.sharingId)

  if (!attempt.isGivenUp) {
    await forgetSharingToUndo(userId, sharing)
  }
}

const undoSharing = async (
  userId: string,
  sharing: StepSharing,
  attempt: SharingAttempt
): Promise<void> => {
  if (!attempt.isWriteStarted) {
    return
  }

  // The time can run out just while the note is being removed, so it is written once more.
  await rememberSharingToUndo(userId, sharing).catch(() => undefined)
  await makeStepPrivateAgain(userId, sharing)
}

const showStepToEveryone = async (stepId: string): Promise<void> => {
  const userId = getSignedInUserId()

  if (!userId) {
    throw new Error('Sign in to change who can see a step')
  }

  const sharing = createSharing(stepId)
  const attempt: SharingAttempt = { isGivenUp: false, isWriteStarted: false }
  const stepWriteQueue = getStepWriteQueue(stepId)

  try {
    await failWhenTooSlow(
      stepWriteQueue.add(() => shareStep(userId, sharing, attempt)),
      SAVE_TIMEOUT_MS
    )
  } catch (error) {
    attempt.isGivenUp = true
    stepWriteQueue.add(() => undoSharing(userId, sharing, attempt)).catch(() => undefined)
    throw error
  }
}

const undoUnfinishedSharing = async (userId: string, sharing: StepSharing): Promise<void> => {
  // A save that was still running when the notes were listed can have succeeded since.
  if (await isSharingToUndo(userId, sharing)) {
    await makeStepPrivateAgain(userId, sharing)
  }
}

/** Saves who can see a step. When it fails, the step ends up private rather than public. */
export const saveStepPrivate = (stepId: string, isPrivate: boolean): Promise<void> => {
  if (isPrivate) {
    return makeStepPrivate(stepId)
  }

  return showStepToEveryone(stepId)
}

/** Undoes what the app could not finish before it was closed: a failed sharing, or removing quotes. */
export const undoUnfinishedStepSharing = async (userId: string): Promise<void> => {
  const sharings = await getSharingsToUndo(userId)

  await Promise.all(
    sharings.map((sharing) =>
      getStepWriteQueue(sharing.stepId).add(() => undoUnfinishedSharing(userId, sharing))
    )
  )
}

/** Resolves once no save or undo of the step's privacy is waiting any more. */
export const waitUntilStepPrivacySettles = (stepId: string): Promise<void> =>
  getStepWriteQueue(stepId).waitUntilEmpty()
