import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { makeStepPrivateAgain } from './makeStepPrivateAgain'
import { forgetSharingToUndo, rememberSharingToUndo } from './sharingsToUndo'
import { getStepPrivacyQueue, STEP_PRIVACY_SAVE_TIMEOUT_MS } from './stepPrivacyQueue'
import { createStepSharing, type StepSharing } from './stepSharing'

interface SharingAttempt {
  /** The author was told that it failed. */
  isGivenUp: boolean
  /** From here on the step can be public on the server, whatever the answer was. */
  isWriteStarted: boolean
}

const shareStep = async (
  userId: string,
  sharing: StepSharing,
  attempt: SharingAttempt,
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
  attempt: SharingAttempt,
): Promise<void> => {
  if (!attempt.isWriteStarted) {
    return
  }

  // The time can run out just while the note is being removed, so it is written once more.
  await rememberSharingToUndo(userId, sharing).catch(() => undefined)
  await makeStepPrivateAgain(userId, sharing)
}

/** When it fails, the step is made private again, however late the write arrives. */
export const showStepToEveryone = async (stepId: string): Promise<void> => {
  const userId = getSignedInUserId()

  if (!userId) {
    throw new Error('Sign in to change who can see a step')
  }

  const sharing = createStepSharing(stepId)
  const attempt: SharingAttempt = { isGivenUp: false, isWriteStarted: false }
  const stepPrivacyQueue = getStepPrivacyQueue(stepId)

  try {
    await failWhenTooSlow(
      stepPrivacyQueue.add(() => shareStep(userId, sharing, attempt)),
      STEP_PRIVACY_SAVE_TIMEOUT_MS,
    )
  } catch (error) {
    attempt.isGivenUp = true
    stepPrivacyQueue.add(() => undoSharing(userId, sharing, attempt)).catch(() => undefined)
    throw error
  }
}
