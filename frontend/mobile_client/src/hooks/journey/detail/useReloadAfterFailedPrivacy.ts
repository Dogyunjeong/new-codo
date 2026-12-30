import { useCallback } from 'react'
import { waitUntilStepPrivacySettles } from '../step-privacy/stepPrivacyQueue'

type SaveStepPrivacy = (stepId: string, isPrivate: boolean) => Promise<boolean>

/**
 * After a failed save nobody knows yet who can see the step, as a late write may
 * still arrive. So the journey reloads once the server holds the final answer.
 */
export const useReloadAfterFailedPrivacy = (saveStepPrivacy: SaveStepPrivacy, reload: () => Promise<void>) =>
  useCallback(
    async (stepId: string, isPrivate: boolean): Promise<boolean> => {
      const isSaved = await saveStepPrivacy(stepId, isPrivate)

      if (!isSaved) {
        void waitUntilStepPrivacySettles(stepId).then(reload)
      }

      return isSaved
    },
    [reload, saveStepPrivacy]
  )
