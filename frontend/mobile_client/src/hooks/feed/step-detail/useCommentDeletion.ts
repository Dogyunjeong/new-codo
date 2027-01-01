import type { CommentDetails } from '@base/shared-types'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'
import { useDialogConfirmation } from '../useDialogConfirmation'

interface CommentDeletionOptions {
  deleteComment: (commentId: string) => Promise<void>
  onDeleted: () => void
}

/** Asks first, then deletes. */
export const useCommentDeletion = ({ deleteComment, onDeleted }: CommentDeletionOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [commentToDelete, setCommentToDelete] = useState<CommentDetails | null>(null)
  const isDialogVisible = commentToDelete !== null

  const cancelDeletion = () => setCommentToDelete(null)

  const deleteChosenComment = async (): Promise<boolean> => {
    if (!commentToDelete) {
      return false
    }

    try {
      await deleteComment(commentToDelete.id)
      return true
    } catch {
      showToast({ message: t('feed.toasts.deleteCommentFailed'), variant: 'error' })
      return false
    }
  }

  const { isConfirming, confirm } = useDialogConfirmation({
    isDialogVisible,
    runConfirmedAction: deleteChosenComment,
    closeDialog: cancelDeletion,
    onSucceeded: onDeleted,
  })

  return {
    isDialogVisible,
    isDeleting: isConfirming,
    askToDelete: setCommentToDelete,
    cancelDeletion,
    confirmDeletion: confirm,
  }
}

export type CommentDeletion = ReturnType<typeof useCommentDeletion>
