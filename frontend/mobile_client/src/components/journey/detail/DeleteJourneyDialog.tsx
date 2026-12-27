import type { JourneySummary } from '@base/shared-types'
import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useDeleteJourney } from '../../../hooks/journey/detail/useDeleteJourney'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { useToast } from '../../common/Toast'

interface DeleteJourneyDialogProps {
  isVisible: boolean
  journey: JourneySummary
  stepsCount: number
  onClose: () => void
  /** Part of the steps may be gone by then. */
  onDeleteFailed: () => void
}

export const DeleteJourneyDialog: React.FC<DeleteJourneyDialogProps> = ({
  isVisible,
  journey,
  stepsCount,
  onClose,
  onDeleteFailed,
}) => {
  const { t } = useTranslation()
  const router = useRouter()
  const { showToast } = useToast()
  const { isDeleting, deleteJourney } = useDeleteJourney(journey.id)
  const message =
    stepsCount === 0
      ? t('journey.detail.deleteJourney.messageWithoutSteps', { title: journey.title })
      : t('journey.detail.deleteJourney.messageWithSteps', {
          title: journey.title,
          count: stepsCount,
        })

  const handleConfirm = async () => {
    const isDeleted = await deleteJourney()
    onClose()

    if (!isDeleted) {
      showToast({ variant: 'error', message: t('journey.detail.deleteJourney.error') })
      onDeleteFailed()
      return
    }

    // Goes back to the tabs, or puts them in place when a link opened this page directly.
    router.dismissTo('/journey')
  }

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('journey.detail.deleteJourney.title')}
      message={message}
      confirmLabel={t('journey.detail.deleteJourney.confirm')}
      isDestructive
      isConfirming={isDeleting}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}
