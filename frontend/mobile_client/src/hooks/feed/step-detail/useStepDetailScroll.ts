import { useCallback, useEffect, useRef } from 'react'
import { LayoutChangeEvent, ScrollView, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'

interface StepDetailScrollOptions {
  replyTargetId: string | undefined
  sentCommentId: string | null
}

/** Scrolls to the comments, the comment being answered, and the comment just sent. */
export const useStepDetailScroll = ({ replyTargetId, sentCommentId }: StepDetailScrollOptions) => {
  const isReducedMotion = useReducedMotion()
  const scrollViewRef = useRef<ScrollView>(null)
  const contentRef = useRef<View>(null)
  const commentsSectionRef = useRef<View>(null)
  const commentRowsRef = useRef(new Map<string, View>())
  const viewportHeightRef = useRef(0)

  const setCommentRow = useCallback((commentId: string, commentRow: View | null) => {
    if (!commentRow) {
      commentRowsRef.current.delete(commentId)
      return
    }

    commentRowsRef.current.set(commentId, commentRow)
  }, [])

  const scrollToOffset = useCallback(
    (offset: number) =>
      scrollViewRef.current?.scrollTo({ y: Math.max(0, offset), animated: !isReducedMotion }),
    [isReducedMotion],
  )

  const scrollToComments = () => {
    if (!contentRef.current) {
      return
    }

    commentsSectionRef.current?.measureLayout(contentRef.current, (_left, top) =>
      scrollToOffset(top),
    )
  }

  /** Puts the comment right above the composer. */
  const scrollToComment = useCallback(
    (commentId: string) => {
      if (!contentRef.current) {
        return
      }

      commentRowsRef.current
        .get(commentId)
        ?.measureLayout(contentRef.current, (_left, top, _width, height) =>
          scrollToOffset(top + height - viewportHeightRef.current),
        )
    },
    [scrollToOffset],
  )

  useEffect(() => {
    if (replyTargetId) {
      scrollToComment(replyTargetId)
    }
  }, [replyTargetId, scrollToComment])

  useEffect(() => {
    if (sentCommentId) {
      scrollToComment(sentCommentId)
    }
  }, [scrollToComment, sentCommentId])

  const handleViewportLayout = ({ nativeEvent }: LayoutChangeEvent) => {
    const viewportHeight = nativeEvent.layout.height
    const hasShrunk = viewportHeight < viewportHeightRef.current

    viewportHeightRef.current = viewportHeight

    // The keyboard and the reply bar open after Reply is pressed and take space from the comments.
    if (hasShrunk && replyTargetId) {
      scrollToComment(replyTargetId)
    }
  }

  return {
    scrollViewRef,
    contentRef,
    commentsSectionRef,
    setCommentRow,
    scrollToComments,
    handleViewportLayout,
  }
}
