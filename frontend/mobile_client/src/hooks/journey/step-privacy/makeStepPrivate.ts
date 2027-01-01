import { QuotesNotRemovedError } from '@base/shared-api-controllers/firestore'
import { PostService } from '../../../services/PostService'
import { getSignedInUserId } from '../../profile/signedInUserId'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { makeStepPrivateAgain } from './makeStepPrivateAgain'
import { rememberSharingToUndo } from './sharingsToUndo'
import { getStepPrivacyQueue, STEP_PRIVACY_SAVE_TIMEOUT_MS } from './stepPrivacyQueue'
import { createStepSharing } from './stepSharing'

/**
 * The step is private, but its words are still in steps of others. The note names a try that
 * never happened, so if the author shares the step again meanwhile, it stays open.
 */
const removeQuotesLater = async (stepId: string): Promise<void> => {
  const userId = getSignedInUserId()

  if (!userId) {
    return
  }

  const sharing = createStepSharing(stepId)
  await rememberSharingToUndo(userId, sharing).catch(() => undefined)
  getStepPrivacyQueue(stepId)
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
export const makeStepPrivate = (stepId: string): Promise<void> =>
  failWhenTooSlow(
    getStepPrivacyQueue(stepId).add(() => writePrivate(stepId)),
    STEP_PRIVACY_SAVE_TIMEOUT_MS,
  )
