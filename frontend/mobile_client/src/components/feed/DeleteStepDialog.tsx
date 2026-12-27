import type { StepDetails } from '@base/shared-types'
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStepActions } from '../../hooks/feed/useStepActions'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { feedTestIds } from './feedTestIds'

interface DeleteStepDialogProps {
  step: StepDetails
  isVisible: boolean
  onClose: () => void
  onDeleted?: () => void
}

export const DeleteStepDialog: React.FC<DeleteStepDialogProps> = ({
  step,
  isVisible,
  onClose,
  onDeleted,
}) => {
  const { t } = useTranslation()
  const { deleteStep } = useStepActions()
  const isDeletingRef = useRef(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleConfirm = async () => {
    // A second press can come before the button is disabled, or while the dialog fades out.
    if (!isVisible || isDeletingRef.current) {
      return
    }

    isDeletingRef.current = true
    setIsDeleting(true)
    const isDeleted = await deleteStep(step)
    isDeletingRef.current = false
    setIsDeleting(false)
    // Also after a failure: the toast that explains it would be behind the dialog.
    onClose()

    if (isDeleted) {
      onDeleted?.()
    }
  }

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('feed.deleteStep.title')}
      message={t('feed.deleteStep.message')}
      confirmLabel={t('feed.deleteStep.confirm')}
      isDestructive
      isConfirming={isDeleting}
      onConfirm={handleConfirm}
      onCancel={onClose}
      testID={feedTestIds.deleteStepDialog}
    />
  )
}
