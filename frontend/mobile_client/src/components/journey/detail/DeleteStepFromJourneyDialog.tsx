import React from 'react'
import { useTranslation } from 'react-i18next'
import { useDeleteStep } from '../../../hooks/journey/detail/useDeleteStep'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { useToast } from '../../common/Toast'

interface DeleteStepFromJourneyDialogProps {
  isVisible: boolean
  stepId: string
  onClose: () => void
  onDeleted: (stepId: string) => void
  /** Its comments and likes may be gone by then. */
  onDeleteFailed: () => void
}

export const DeleteStepFromJourneyDialog: React.FC<DeleteStepFromJourneyDialogProps> = ({
  isVisible,
  stepId,
  onClose,
  onDeleted,
  onDeleteFailed,
}) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { isDeleting, deleteStep } = useDeleteStep()

  const handleConfirm = async () => {
    const isDeleted = await deleteStep(stepId)
    onClose()

    if (!isDeleted) {
      showToast({ variant: 'error', message: t('journey.detail.deleteStep.error') })
      onDeleteFailed()
      return
    }

    onDeleted(stepId)
  }

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('journey.detail.deleteStep.title')}
      message={t('journey.detail.deleteStep.message')}
      confirmLabel={t('journey.detail.deleteStep.confirm')}
      isDestructive
      isConfirming={isDeleting}
      onConfirm={handleConfirm}
      onCancel={onClose}
    />
  )
}
