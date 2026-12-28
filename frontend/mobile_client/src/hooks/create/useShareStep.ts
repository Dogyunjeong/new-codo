import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { PostService } from '../../services/PostService'
import { extractHashtags } from './extractHashtags'
import { saveLastUsedJourneyId } from './lastUsedJourney'
import { clearNewStepDraft } from './newStepDraftStorage'
import { isShareFailureSolved, ShareFailure, toShareFailure } from './shareFailure'

interface UseShareStepOptions {
  userId: string
  /** The same for every try, or the step can be saved twice */
  stepId: string
  journeyId: string | null
  values: NewStepFormValues
  /** Only the author can see it: the step is private, or its journey is */
  isSavedPrivately: boolean
}

export const useShareStep = ({
  userId,
  stepId,
  journeyId,
  values,
  isSavedPrivately,
}: UseShareStepOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { notifyStepCreated, hideModal } = useAddStepModal()
  const [isSharing, setIsSharing] = useState(false)
  const [isStepShared, setIsStepShared] = useState(false)
  const [lastFailure, setLastFailure] = useState<ShareFailure | null>(null)
  // A second tap can come before the state above is rendered.
  const isSharingRef = useRef(false)
  const inspirationStepId = values.inspiration?.stepId

  /** Null when the step is saved */
  const createStep = async (chosenJourneyId: string): Promise<ShareFailure | null> => {
    const content = values.content.trim()

    try {
      await PostService.getInstance().createStep({
        stepId,
        journeyId: chosenJourneyId,
        isPrivate: values.isPrivate,
        happenedAt: values.happenedAt ?? undefined,
        content,
        localPhotoUris: values.photoUris,
        linkUrl: values.linkUrl ?? undefined,
        moment: values.moment,
        isMilestone: values.isMilestone,
        hashtags: extractHashtags(content),
        inspiredFromStepId: inspirationStepId,
      })
      return null
    } catch (error) {
      console.error('[NewStep] Failed to share the step:', error)
      return toShareFailure(error, { journeyId: chosenJourneyId, inspirationStepId })
    }
  }

  const shareStep = async () => {
    if (isSharingRef.current || !journeyId) {
      return
    }

    isSharingRef.current = true
    setIsSharing(true)
    setLastFailure(null)

    const failure = await createStep(journeyId)

    if (failure) {
      isSharingRef.current = false
      setIsSharing(false)
      setLastFailure(failure)
      return
    }

    // Sharing stays locked from here, so nothing can be sent again while the modal closes.
    setIsStepShared(true)
    await Promise.all([saveLastUsedJourneyId(userId, journeyId), clearNewStepDraft(userId)])
    notifyStepCreated({ stepId, journeyId })
    hideModal()
    showToast({
      message: isSavedPrivately
        ? t('create.openLine.privateStep.saveSucceeded')
        : t('create.shareSucceeded'),
      variant: 'success',
    })
  }

  const isFailureShown =
    lastFailure !== null && !isShareFailureSolved(lastFailure, journeyId, inspirationStepId)

  return {
    isSharing,
    isStepShared,
    shareFailureReason: isFailureShown ? lastFailure.reason : null,
    shareStep,
  }
}
