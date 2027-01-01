import { makeStepPrivateAgain } from './makeStepPrivateAgain'
import { getSharingsToUndo, isSharingToUndo } from './sharingsToUndo'
import { getStepPrivacyQueue } from './stepPrivacyQueue'
import type { StepSharing } from './stepSharing'

const undoUnfinishedSharing = async (userId: string, sharing: StepSharing): Promise<void> => {
  // A save that was still running when the notes were listed can have succeeded since.
  if (await isSharingToUndo(userId, sharing)) {
    await makeStepPrivateAgain(userId, sharing)
  }
}

/** Undoes what the app could not finish before it was closed: a failed sharing, or removing quotes. */
export const undoUnfinishedStepSharing = async (userId: string): Promise<void> => {
  const sharings = await getSharingsToUndo(userId)

  await Promise.all(
    sharings.map((sharing) =>
      getStepPrivacyQueue(sharing.stepId).add(() => undoUnfinishedSharing(userId, sharing)),
    ),
  )
}
