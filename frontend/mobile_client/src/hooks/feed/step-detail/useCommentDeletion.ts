import type { CommentDetails } from '@base/shared-types'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../../components/common/Toast'

interface CommentDeletionOptions {
  deleteComment: (commentId: string) => Promise<void>
  onDeleted: () => void
}

/** Asks first, then deletes. */
export const useCommentDeletion = ({ deleteComment, onDeleted }: CommentDeletionOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const isDeletingRef = useRef(false)
  const [commentToDelete, setCommentToDelete] = useState<CommentDetails | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const cancelDeletion = () => setCommentToDelete(null)

  const confirmDeletion = async () => {
    // A second press before the button is disabled would lower the count twice.
    if (!commentToDelete || isDeletingRef.current) {
      return
    }

    isDeletingRef.current = true
    setIsDeleting(true)

    try {
      await deleteComment(commentToDelete.id)
      onDeleted()
    } catch {
      showToast({ message: t('feed.toasts.deleteCommentFailed'), variant: 'error' })
    } finally {
      isDeletingRef.current = false
      setIsDeleting(false)
      // Also after a failure: the toast that explains it would be behind the dialog.
      setCommentToDelete(null)
    }
  }

  return {
    isDialogVisible: commentToDelete !== null,
    isDeleting,
    askToDelete: setCommentToDelete,
    cancelDeletion,
    confirmDeletion,
  }
}
