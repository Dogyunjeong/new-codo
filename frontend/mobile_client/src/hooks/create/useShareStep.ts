import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { PostService } from '../../services/PostService'
import { extractHashtags } from './extractHashtags'
import { saveLastUsedJourneyId } from './lastUsedJourney'
import { clearNewStepDraft } from './newStepDraftStorage'

interface UseShareStepOptions {
  userId: string
  journeyId: string | null
  values: NewStepFormValues
}

export const useShareStep = ({ userId, journeyId, values }: UseShareStepOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { notifyStepCreated, hideModal } = useAddStepModal()
  const [isSharing, setIsSharing] = useState(false)
  const [isStepShared, setIsStepShared] = useState(false)
  const [hasShareFailed, setHasShareFailed] = useState(false)
  // A second tap can come before the state above is rendered.
  const isSharingRef = useRef(false)

  const createStep = async (chosenJourneyId: string): Promise<boolean> => {
    const content = values.content.trim()

    try {
      await PostService.getInstance().createStep({
        journeyId: chosenJourneyId,
        content,
        localPhotoUris: values.photoUris,
        linkUrl: values.linkUrl ?? undefined,
        moment: values.moment,
        isMilestone: values.isMilestone,
        hashtags: extractHashtags(content),
        inspiredFromStepId: values.inspiration?.stepId,
      })
      return true
    } catch (error) {
      console.error('[NewStep] Failed to share the step:', error)
      return false
    }
  }

  const shareStep = async () => {
    if (isSharingRef.current || !journeyId) {
      return
    }

    isSharingRef.current = true
    setIsSharing(true)
    setHasShareFailed(false)

    const isStepCreated = await createStep(journeyId)

    if (!isStepCreated) {
      isSharingRef.current = false
      setIsSharing(false)
      setHasShareFailed(true)
      return
    }

    // Sharing stays locked from here, so nothing can be sent again while the modal closes.
    setIsStepShared(true)
    await Promise.all([saveLastUsedJourneyId(userId, journeyId), clearNewStepDraft(userId)])
    notifyStepCreated()
    hideModal()
    showToast({ message: t('create.shareSucceeded'), variant: 'success' })
  }

  return { isSharing, isStepShared, hasShareFailed, shareStep }
}
