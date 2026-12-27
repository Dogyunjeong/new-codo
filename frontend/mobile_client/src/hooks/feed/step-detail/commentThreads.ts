import type { CommentDetails } from '@base/shared-types'

export interface CommentThread {
  comment: CommentDetails
  /** Oldest first, answers to replies included: threads are one level deep. */
  replies: CommentDetails[]
}

/** `passedCommentIds` ends the search if stored comments ever answer each other in a circle. */
const findThreadStart = (
  comment: CommentDetails,
  commentsById: Map<string, CommentDetails>,
  passedCommentIds: string[] = [],
): CommentDetails => {
  const parentComment = comment.parentCommentId && commentsById.get(comment.parentCommentId)

  // Replies outlive a deleted parent, and then start a thread of their own.
  if (!parentComment || passedCommentIds.includes(parentComment.id)) {
    return comment
  }

  return findThreadStart(parentComment, commentsById, [...passedCommentIds, comment.id])
}

/** Groups comments into threads. Both keep the order of `comments`. */
export const buildCommentThreads = (comments: CommentDetails[]): CommentThread[] => {
  const commentsById = new Map(comments.map((comment) => [comment.id, comment]))
  const repliesByThreadId = new Map<string, CommentDetails[]>()

  const threadStarts = comments.filter((comment) => {
    const threadStart = findThreadStart(comment, commentsById)

    if (threadStart.id === comment.id) {
      return true
    }

    const replies = repliesByThreadId.get(threadStart.id) ?? []
    repliesByThreadId.set(threadStart.id, [...replies, comment])
    return false
  })

  return threadStarts.map((comment) => ({
    comment,
    replies: repliesByThreadId.get(comment.id) ?? [],
  }))
}
