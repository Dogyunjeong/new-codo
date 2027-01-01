import { useTranslation } from 'react-i18next'
import type { StepDetails } from '@base/shared-types'
import { useToast } from '../../components/common/Toast'
import { PostService } from '../../services/PostService'
import { withLike } from '../feed/stepValues'
import { ProfileData } from './useProfileData'
import { useStepToggle } from './useStepToggle'

/** Like and save, for the steps on a profile. */
export const useProfileStepReactions = ({
  changeStep,
  saveGuard,
}: Pick<ProfileData, 'changeStep' | 'saveGuard'>) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const postService = PostService.getInstance()

  const setStepLiked = useStepToggle({
    saveGuard,
    showOnStep: (stepId, isLiked) => changeStep(stepId, (step) => withLike(step, isLiked)),
    saveOnServer: (stepId, isLiked) => postService.setStepLiked(stepId, isLiked),
    onSaveRefused: (isLiked) =>
      showToast({
        message: t(`profile.view.actionError.${isLiked ? 'like' : 'unlike'}`),
        variant: 'error',
      }),
  })

  const setStepSaved = useStepToggle({
    saveGuard,
    showOnStep: (stepId, isSavedByMe) => changeStep(stepId, (step) => ({ ...step, isSavedByMe })),
    saveOnServer: (stepId, isSaved) => postService.setStepSaved(stepId, isSaved),
    onSaveRefused: (isSaved) =>
      showToast({
        message: t(`profile.view.actionError.${isSaved ? 'save' : 'unsave'}`),
        variant: 'error',
      }),
  })

  return {
    toggleLike: (step: StepDetails) => setStepLiked(step.id, !step.isLikedByMe),
    toggleSave: (step: StepDetails) => setStepSaved(step.id, !step.isSavedByMe),
  }
}
