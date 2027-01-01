import type { StepWithOutcome } from '@base/shared-types'
import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { saveStepPrivate } from '../step-privacy/saveStepPrivate'
import { useOptimisticFlags } from './useOptimisticFlags'

/** Step privacy that shows at once and goes back with a toast when it can't be saved. */
export const useStepPrivacy = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const {
    getFlag: getPrivateFlag,
    changeFlag: changePrivateFlag,
    trackReload: trackPrivacyReload,
  } = useOptimisticFlags(saveStepPrivate)
  const runningChangesRef = useRef(new Map<string, Promise<boolean>>())

  const applyPrivacy = useCallback(
    (step: StepWithOutcome): StepWithOutcome => ({
      ...step,
      isPrivate: getPrivateFlag(step.id) ?? step.isPrivate,
    }),
    [getPrivateFlag],
  )

  const savePrivacy = useCallback(
    async (stepId: string, isPrivate: boolean): Promise<boolean> => {
      const failedValue = await changePrivateFlag(stepId, isPrivate)

      if (failedValue === undefined) {
        return true
      }

      showToast({
        variant: 'error',
        message: failedValue
          ? t('journey.detail.visibilityErrors.makePrivate')
          : t('journey.detail.visibilityErrors.showToEveryone'),
      })
      return false
    },
    [changePrivateFlag, showToast, t],
  )

  /** Resolves with false when the change could not be saved and was undone. */
  const setStepPrivate = useCallback(
    (stepId: string, isPrivate: boolean): Promise<boolean> => {
      const runningChange = runningChangesRef.current.get(stepId)

      // The change that is under way also saves this newer one, so both end the same way.
      if (runningChange) {
        void changePrivateFlag(stepId, isPrivate)
        return runningChange
      }

      const change = savePrivacy(stepId, isPrivate).finally(() =>
        runningChangesRef.current.delete(stepId),
      )
      runningChangesRef.current.set(stepId, change)
      return change
    },
    [changePrivateFlag, savePrivacy],
  )

  return { applyPrivacy, setStepPrivate, trackPrivacyReload }
}
