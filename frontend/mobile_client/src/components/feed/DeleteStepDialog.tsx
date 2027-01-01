import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { useDialogConfirmation } from '../../hooks/feed/useDialogConfirmation'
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
  const { isConfirming, confirm } = useDialogConfirmation({
    isDialogVisible: isVisible,
    runConfirmedAction: () => deleteStep(step),
    closeDialog: onClose,
    onSucceeded: onDeleted,
  })

  return (
    <ConfirmDialog
      isVisible={isVisible}
      title={t('feed.deleteStep.title')}
      message={t('feed.deleteStep.message')}
      confirmLabel={t('feed.deleteStep.confirm')}
      isDestructive
      isConfirming={isConfirming}
      onConfirm={confirm}
      onCancel={onClose}
      testID={feedTestIds.deleteStepDialog}
    />
  )
}
