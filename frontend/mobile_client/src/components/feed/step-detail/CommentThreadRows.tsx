import type { CommentDetails } from '@base/shared-types'
import React from 'react'
import type { View } from 'react-native'
import type { CommentThread } from '../../../hooks/feed/step-detail/commentThreads'
import { CommentRow } from './CommentRow'

interface CommentThreadRowsProps {
  thread: CommentThread
  replyTargetId: string | undefined
  onAuthorPress: (userId: string) => void
  onReplyPress: (comment: CommentDetails) => void
  onDeletePress: (comment: CommentDetails) => void
  onCommentRowRef: (commentId: string, commentRow: View | null) => void
}

/** A comment and its replies. Only the comment can be answered. */
export const CommentThreadRows: React.FC<CommentThreadRowsProps> = ({
  thread,
  replyTargetId,
  onAuthorPress,
  onReplyPress,
  onDeletePress,
  onCommentRowRef,
}) => (
  <>
    <CommentRow
      ref={(commentRow) => onCommentRowRef(thread.comment.id, commentRow)}
      comment={thread.comment}
      isReplyTarget={thread.comment.id === replyTargetId}
      onAuthorPress={onAuthorPress}
      onReplyPress={onReplyPress}
      onDeletePress={onDeletePress}
    />
    {thread.replies.map((reply) => (
      <CommentRow
        key={reply.id}
        ref={(commentRow) => onCommentRowRef(reply.id, commentRow)}
        comment={reply}
        isNested
        onAuthorPress={onAuthorPress}
        onDeletePress={onDeletePress}
      />
    ))}
  </>
)
