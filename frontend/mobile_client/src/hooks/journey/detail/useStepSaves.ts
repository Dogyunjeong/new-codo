import type { StepWithOutcome } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { saveStepSaved } from './saveStepSaved'
import { useOptimisticFlags } from './useOptimisticFlags'

/** Saves that show at once and go back with a toast when they can't be saved. */
export const useStepSaves = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const {
    getFlag: getSavedFlag,
    changeFlag: changeSavedFlag,
    trackReload: trackSavesReload,
  } = useOptimisticFlags(saveStepSaved)

  const applySaves = useCallback(
    (step: StepWithOutcome): StepWithOutcome => ({
      ...step,
      isSavedByMe: getSavedFlag(step.id) ?? step.isSavedByMe,
    }),
    [getSavedFlag]
  )

  const setStepSaved = useCallback(
    async (stepId: string, isSaved: boolean) => {
      const failedValue = await changeSavedFlag(stepId, isSaved)

      if (failedValue === undefined) {
        return
      }

      showToast({
        variant: 'error',
        message: failedValue
          ? t('journey.detail.reactionErrors.save')
          : t('journey.detail.reactionErrors.removeFromSaved'),
      })
    },
    [changeSavedFlag, showToast, t],
  )

  return { applySaves, setStepSaved, trackSavesReload }
}
