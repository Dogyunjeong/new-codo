import { useTranslation } from 'react-i18next'
import type { StepDetails } from '@base/shared-types'
import { useToast } from '../../components/common/Toast'
import { shareText } from '../sharing/shareText'

export const useStepSharing = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()

  const getStepText = ({ content, author }: StepDetails) => {
    if (content === '') {
      return t('profile.view.share.stepWithoutText', { name: author.displayName })
    }

    return t('profile.view.share.stepWithText', { text: content, name: author.displayName })
  }

  const shareStep = async (step: StepDetails) => {
    try {
      const shareOutcome = await shareText(getStepText(step))

      if (shareOutcome === 'copied') {
        showToast({ message: t('profile.view.share.copied'), variant: 'success' })
      }
    } catch {
      showToast({ message: t('profile.view.actionError.share'), variant: 'error' })
    }
  }

  return { shareStep }
}
