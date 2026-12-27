import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import type { NewStepFormValues } from '../../components/create/newStepTypes'
import { useAddStepModal } from '../../contexts/AddStepModalContext'
import { clearNewStepDraft, keepNewStepDraft, KeptDraft } from './newStepDraftStorage'
import { waitForIosModalTransition } from './waitForIosModalTransition'

type LeavingStage = 'staying' | 'asking' | 'keepingDraft' | 'leaving'

interface UseLeaveStepOptions {
  userId: string
  draft: NewStepFormValues
  hasContent: boolean
  isStoredDraftRead: boolean
  /** While the step is being shared, or the modal is about to hide for the journey form */
  isClosingBlocked: boolean
}

/** Closes the modal, and asks first when something would be lost. */
export const useLeaveStep = ({
  userId,
  draft,
  hasContent,
  isStoredDraftRead,
  isClosingBlocked,
}: UseLeaveStepOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { hideModal } = useAddStepModal()
  const [stage, setStage] = useState<LeavingStage>('staying')
  const [hasDraftFailed, setHasDraftFailed] = useState(false)

  /** iOS must close the dialog before the modal below it. */
  const closeDialogAndModal = async () => {
    setStage('leaving')
    await waitForIosModalTransition()
    hideModal()
  }

  const requestClose = () => {
    if (isClosingBlocked || stage !== 'staying') {
      return
    }

    if (hasContent) {
      setHasDraftFailed(false)
      setStage('asking')
      return
    }

    // A kept draft was filled in and the person emptied it, so it must not come back.
    if (isStoredDraftRead) {
      clearNewStepDraft(userId)
    }

    hideModal()
  }

  const showDraftKept = (keptDraft: KeptDraft) => {
    if (keptDraft === 'withoutPhotos') {
      showToast({ message: t('create.leave.draftKeptWithoutPhotos') })
      return
    }

    showToast({ message: t('create.leave.draftKept'), variant: 'success' })
  }

  const keepDraft = async () => {
    setHasDraftFailed(false)
    setStage('keepingDraft')

    try {
      const keptDraft = await keepNewStepDraft(userId, draft)
      await closeDialogAndModal()
      showDraftKept(keptDraft)
    } catch (error) {
      console.error('[NewStep] Failed to keep the draft:', error)
      setHasDraftFailed(true)
      setStage('asking')
    }
  }

  const discardStep = async () => {
    setStage('leaving')
    await clearNewStepDraft(userId)
    await closeDialogAndModal()
  }

  const keepEditing = () => {
    if (stage === 'asking') {
      setStage('staying')
    }
  }

  return {
    isLeaving: stage === 'leaving',
    isAskingToLeave: stage === 'asking' || stage === 'keepingDraft',
    isKeepingDraft: stage === 'keepingDraft',
    hasDraftFailed,
    requestClose,
    keepDraft,
    discardStep,
    keepEditing,
  }
}
