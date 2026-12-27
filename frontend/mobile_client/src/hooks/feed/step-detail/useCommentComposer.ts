import type { CommentDetails } from '@base/shared-types'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TextInput } from 'react-native'
import { useToast } from '../../../components/common/Toast'
import type { CommentsState } from './useStepComments'

interface CommentComposerOptions {
  commentsState: CommentsState
  sendComment: (content: string, parentCommentId?: string) => Promise<CommentDetails>
  announce: (message: string) => void
}

const isCommentGone = (commentsState: CommentsState, commentId: string): boolean =>
  commentsState.status === 'ready' &&
  !commentsState.comments.some((comment) => comment.id === commentId)

/** Keeps what was typed after Send was pressed. */
const removeSentText = (currentText: string, sentText: string): string => {
  if (!currentText.startsWith(sentText)) {
    return currentText
  }

  return currentText.slice(sentText.length)
}

export const useCommentComposer = ({
  commentsState,
  sendComment,
  announce,
}: CommentComposerOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const inputRef = useRef<TextInput>(null)
  const isSendingRef = useRef(false)
  const [text, setText] = useState('')
  const [chosenReplyTarget, setChosenReplyTarget] = useState<CommentDetails | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [sentCommentId, setSentCommentId] = useState<string | null>(null)
  const isTextEmpty = text.trim() === ''
  // A comment that was deleted, or whose author was blocked, can't be answered anymore.
  const replyTarget =
    chosenReplyTarget && !isCommentGone(commentsState, chosenReplyTarget.id)
      ? chosenReplyTarget
      : null

  const startReply = (comment: CommentDetails) => {
    setChosenReplyTarget(comment)
    announce(t('feed.comments.replyingTo', { username: comment.author.username }))
    inputRef.current?.focus()
  }

  const cancelReply = () => setChosenReplyTarget(null)

  const stopReplyingTo = (commentId: string | undefined) =>
    setChosenReplyTarget((currentTarget) =>
      currentTarget?.id === commentId ? null : currentTarget,
    )

  const send = async () => {
    // The ref also stops a second press that comes before the button is disabled.
    if (isTextEmpty || isSendingRef.current) {
      return
    }

    const parentCommentId = replyTarget?.id

    isSendingRef.current = true
    setIsSending(true)

    try {
      const sentComment = await sendComment(text, parentCommentId)

      setText((currentText) => removeSentText(currentText, text))
      stopReplyingTo(parentCommentId)
      setSentCommentId(sentComment.id)
      announce(t('feed.comments.sent'))
    } catch {
      showToast({ message: t('feed.toasts.sendCommentFailed'), variant: 'error' })
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  return {
    inputRef,
    text,
    setText,
    replyTarget,
    startReply,
    cancelReply,
    isSending,
    isTextEmpty,
    send,
    sentCommentId,
  }
}

export type CommentComposerControls = ReturnType<typeof useCommentComposer>
