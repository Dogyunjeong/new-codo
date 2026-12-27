import type { CommentDetails } from '@base/shared-types'
import { useCallback, useMemo, useState } from 'react'
import { PostService } from '../../../services/PostService'
import { publishStepChange, StepChange, useStepChanges } from '../stepChanges'

export type CommentsState =
  | { status: 'loading' }
  | { status: 'ready'; comments: CommentDetails[] }
  | { status: 'error' }

const publishCommentsCountChange = (stepId: string, countChange: 1 | -1) =>
  publishStepChange({
    type: 'updated',
    stepId,
    applyChange: (step) => ({
      ...step,
      commentsCount: Math.max(0, step.commentsCount + countChange),
    }),
  })

/** The comments of one step, oldest first. */
export const useStepComments = (stepId: string) => {
  const [loadedState, setLoadedState] = useState<CommentsState>({ status: 'loading' })
  // Kept apart from the loaded comments, so a load that started earlier can't undo them.
  const [sentComments, setSentComments] = useState<CommentDetails[]>([])
  const [deletedCommentIds, setDeletedCommentIds] = useState<string[]>([])

  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([])

  const handleStepChange = useCallback((change: StepChange) => {
    if (change.type === 'authorBlocked') {
      setBlockedUserIds((userIds) => [...userIds, change.userId])
    }
  }, [])

  useStepChanges(handleStepChange)

  /** Resolves to whether it worked. After a failure comments that are already shown stay. */
  const loadComments = useCallback(async (): Promise<boolean> => {
    try {
      const comments = await PostService.getInstance().getComments(stepId)
      setLoadedState({ status: 'ready', comments })
      return true
    } catch {
      setLoadedState((currentState) =>
        currentState.status === 'ready' ? currentState : { status: 'error' },
      )
      return false
    }
  }, [stepId])

  const showCommentsLoading = useCallback(() => setLoadedState({ status: 'loading' }), [])

  const sendComment = async (
    content: string,
    parentCommentId?: string,
  ): Promise<CommentDetails> => {
    const sentComment = await PostService.getInstance().addComment(stepId, content, parentCommentId)

    setSentComments((comments) => [...comments, sentComment])
    publishCommentsCountChange(stepId, 1)

    return sentComment
  }

  const deleteComment = async (commentId: string): Promise<void> => {
    await PostService.getInstance().deleteComment(stepId, commentId)

    setDeletedCommentIds((commentIds) => [...commentIds, commentId])
    publishCommentsCountChange(stepId, -1)
  }

  const commentsState = useMemo((): CommentsState => {
    if (loadedState.status !== 'ready') {
      return loadedState
    }

    const loadedCommentIds = new Set(loadedState.comments.map((comment) => comment.id))
    const newlySentComments = sentComments.filter((comment) => !loadedCommentIds.has(comment.id))
    const comments = [...loadedState.comments, ...newlySentComments].filter(
      (comment) =>
        !deletedCommentIds.includes(comment.id) && !blockedUserIds.includes(comment.author.userId),
    )

    return { status: 'ready', comments }
  }, [blockedUserIds, deletedCommentIds, loadedState, sentComments])

  return { commentsState, loadComments, showCommentsLoading, sendComment, deleteComment }
}
