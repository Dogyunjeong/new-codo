import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { failWhenTooSlow } from '../failWhenTooSlow'
import { getWriteQueue } from '../writeQueue'
import { makeStepPrivateAgain } from './makeStepPrivateAgain'
import {
  forgetStepToMakePrivate,
  getStepIdsToMakePrivate,
  isStepToMakePrivate,
  rememberStepToMakePrivate,
} from './stepsToMakePrivate'

const SAVE_TIMEOUT_MS = 10_000

interface SharingAttempt {
  /** The author was told that it failed. */
  isGivenUp: boolean
  /** From here on the step can be public on the server, whatever the answer was. */
  isWriteStarted: boolean
}

const getStepWriteQueue = (stepId: string) => getWriteQueue(`posts/${stepId}`)

const writePrivacy = (stepId: string, isPrivate: boolean): Promise<void> =>
  PostService.getInstance().setStepPrivate(stepId, isPrivate)

/** A late write may still arrive. It leaves the step private, which is safe, so nothing undoes it. */
const makeStepPrivate = (stepId: string): Promise<void> =>
  failWhenTooSlow(
    getStepWriteQueue(stepId).add(() => writePrivacy(stepId, true)),
    SAVE_TIMEOUT_MS
  )

const shareStep = async (
  userId: string,
  stepId: string,
  attempt: SharingAttempt
): Promise<void> => {
  // Its turn can come after the time is up, and then the author no longer expects it.
  if (attempt.isGivenUp) {
    return
  }

  await rememberStepToMakePrivate(userId, stepId)

  if (attempt.isGivenUp) {
    await forgetStepToMakePrivate(userId, stepId)
    return
  }

  attempt.isWriteStarted = true
  await writePrivacy(stepId, false)

  if (!attempt.isGivenUp) {
    await forgetStepToMakePrivate(userId, stepId)
  }
}

const undoSharing = async (
  userId: string,
  stepId: string,
  attempt: SharingAttempt
): Promise<void> => {
  if (!attempt.isWriteStarted) {
    return
  }

  // The time can run out just while the note is being removed, so it is written once more.
  await rememberStepToMakePrivate(userId, stepId).catch(() => undefined)
  await makeStepPrivateAgain(userId, stepId)
}

const showStepToEveryone = async (stepId: string): Promise<void> => {
  const userId = getSignedInUserId()

  if (!userId) {
    throw new Error('Sign in to change who can see a step')
  }

  const attempt: SharingAttempt = { isGivenUp: false, isWriteStarted: false }
  const stepWriteQueue = getStepWriteQueue(stepId)

  try {
    await failWhenTooSlow(
      stepWriteQueue.add(() => shareStep(userId, stepId, attempt)),
      SAVE_TIMEOUT_MS
    )
  } catch (error) {
    attempt.isGivenUp = true
    stepWriteQueue.add(() => undoSharing(userId, stepId, attempt)).catch(() => undefined)
    throw error
  }
}

const undoUnfinishedSharingOfStep = async (userId: string, stepId: string): Promise<void> => {
  // A save that was still running when the steps were listed can have succeeded since.
  if (await isStepToMakePrivate(userId, stepId)) {
    await makeStepPrivateAgain(userId, stepId)
  }
}

/** Saves who can see a step. When it fails, the step ends up private rather than public. */
export const saveStepPrivate = (stepId: string, isPrivate: boolean): Promise<void> => {
  if (isPrivate) {
    return makeStepPrivate(stepId)
  }

  return showStepToEveryone(stepId)
}

/** Makes the steps private whose sharing the app could not finish or undo before it was closed. */
export const undoUnfinishedStepSharing = async (userId: string): Promise<void> => {
  const stepIds = await getStepIdsToMakePrivate(userId)

  await Promise.all(
    stepIds.map((stepId) =>
      getStepWriteQueue(stepId).add(() => undoUnfinishedSharingOfStep(userId, stepId))
    )
  )
}

/** Resolves once no save or undo of the step's privacy is waiting any more. */
export const waitUntilStepPrivacySettles = (stepId: string): Promise<void> =>
  getStepWriteQueue(stepId).waitUntilEmpty()
