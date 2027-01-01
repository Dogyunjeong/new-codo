import type { StepDetails } from '@base/shared-types'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { PostService } from '../../services/PostService'
import { saveStepVisibility } from './saveStepVisibility'
import { publishStepChange } from './stepChanges'
import { toggleLikeReaction, toggleSaveReaction } from './stepReactions'

export interface StepSaving {
  toggleStepLiked: (step: StepDetails) => Promise<void>
  toggleStepSaved: (step: StepDetails) => Promise<void>
  /** The author's choice for this one step, in a public journey */
  changeStepVisibility: (step: StepDetails, isPrivate: boolean) => Promise<void>
  /** Resolves to whether the step is gone. */
  deleteStep: (step: StepDetails) => Promise<boolean>
}

/** What a person can change about a step. Every open screen shows it; a toast tells when it fails. */
export const useStepSaving = (): StepSaving => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const toggleStepLiked = useCallback(
    async (step: StepDetails) => {
      const isLikeUpdated = await toggleLikeReaction(step)

      if (!isLikeUpdated) {
        showToast({ message: t('feed.toasts.likeFailed'), variant: 'error' })
      }
    },
    [showToast, t],
  )

  const toggleStepSaved = useCallback(
    async (step: StepDetails) => {
      const isSaveUpdated = await toggleSaveReaction(step)

      if (!isSaveUpdated) {
        showToast({ message: t('feed.toasts.saveFailed'), variant: 'error' })
      }
    },
    [showToast, t],
  )

  const changeStepVisibility = useCallback(
    async (step: StepDetails, isPrivate: boolean) => {
      try {
        await saveStepVisibility(step, isPrivate)
      } catch {
        showToast({ message: t('feed.toasts.changeStepVisibilityFailed'), variant: 'error' })
      }
    },
    [showToast, t],
  )

  const deleteStep = useCallback(
    async (step: StepDetails) => {
      try {
        await PostService.getInstance().deleteStep(step.id)
      } catch {
        showToast({ message: t('feed.toasts.deleteStepFailed'), variant: 'error' })
        return false
      }

      publishStepChange({ type: 'deleted', stepId: step.id })
      return true
    },
    [showToast, t],
  )

  return useMemo(
    () => ({ toggleStepLiked, toggleStepSaved, changeStepVisibility, deleteStep }),
    [toggleStepLiked, toggleStepSaved, changeStepVisibility, deleteStep],
  )
}
