import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common'
import { PostService } from '../../services/PostService'
import { notifyProfileChanged } from './profileChanges'
import { ProfileData } from './useProfileData'

export const useStepDeletion = ({
  removeStep,
  saveGuard,
}: Pick<ProfileData, 'removeStep' | 'saveGuard'>) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [isDeletingStep, setIsDeletingStep] = useState(false)

  const deleteStep = async (stepId: string) => {
    const deletion = PostService.getInstance().deleteStep(stepId)
    saveGuard.trackSave(deletion)
    setIsDeletingStep(true)

    try {
      await deletion
      removeStep(stepId)
      // The journey card holds a step count and maybe the step's photo.
      notifyProfileChanged()
    } catch {
      showToast({ message: t('profile.view.actionError.delete'), variant: 'error' })
    } finally {
      setIsDeletingStep(false)
    }
  }

  return { deleteStep, isDeletingStep }
}
