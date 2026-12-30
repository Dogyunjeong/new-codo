import { BiometricAuthService } from '../../services/auth/BiometricAuthService'
import { GoogleAuthService } from '../../services/auth/GoogleAuthService'
import { clearPendingProfile } from '../../services/auth/pendingProfile'
import { forgetStartedDeletion } from '../../services/auth/startedDeletion'
import { SecureStorage } from '../../services/storage/SecureStorage'
import { clearLastUsedJourneyId } from '../create/lastUsedJourney'
import { clearSharingsToUndo } from '../journey/step-privacy/sharingsToUndo'
import { clearNewStepDraft } from '../create/newStepDraftStorage'

/**
 * Removes what this device still keeps of a deleted account. None of the steps
 * throws. Firebase removes its own session when the login is deleted.
 */
export const clearAccountFromDevice = async (userId: string): Promise<void> => {
  await Promise.all([
    clearNewStepDraft(userId),
    clearLastUsedJourneyId(userId),
    clearSharingsToUndo(userId),
    clearPendingProfile(userId),
    forgetStartedDeletion(userId),
    BiometricAuthService.disableBiometric(),
    GoogleAuthService.forgetChosenAccount(),
    SecureStorage.clearOldSession(),
  ])
}
