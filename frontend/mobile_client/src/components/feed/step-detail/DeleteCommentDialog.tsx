import React from 'react'
import { useTranslation } from 'react-i18next'
import type { CommentDeletion } from '../../../hooks/feed/step-detail/useCommentDeletion'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { feedTestIds } from '../feedTestIds'

interface DeleteCommentDialogProps {
  deletion: CommentDeletion
}

export const DeleteCommentDialog: React.FC<DeleteCommentDialogProps> = ({ deletion }) => {
  const { t } = useTranslation()

  return (
    <ConfirmDialog
      isVisible={deletion.isDialogVisible}
      title={t('feed.comments.deleteDialog.title')}
      message={t('feed.comments.deleteDialog.message')}
      confirmLabel={t('feed.comments.deleteDialog.confirm')}
      isDestructive
      isConfirming={deletion.isDeleting}
      onConfirm={deletion.confirmDeletion}
      onCancel={deletion.cancelDeletion}
      testID={feedTestIds.comments.deleteDialog}
    />
  )
}
