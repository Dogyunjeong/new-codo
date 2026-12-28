import type { CommentDetails } from '@base/shared-types'
import React, { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import type { CommentThread } from '../../../hooks/feed/step-detail/commentThreads'
import type { CommentsState } from '../../../hooks/feed/step-detail/useStepComments'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { EmptyState } from '../../common/EmptyState'
import { ErrorState } from '../../common/ErrorState'
import { feedTestIds } from '../feedTestIds'
import { CommentsSkeleton } from './CommentsSkeleton'
import { CommentThreadRows } from './CommentThreadRows'

interface CommentsSectionProps {
  ref: Ref<View>
  commentsState: CommentsState
  shownThreads: CommentThread[]
  hasMoreThreads: boolean
  replyTargetId: string | undefined
  onShowMorePress: () => void
  onAuthorPress: (userId: string) => void
  onRetry: () => void
  onReplyPress: (comment: CommentDetails) => void
  onDeletePress: (comment: CommentDetails) => void
  onCommentRowRef: (commentId: string, commentRow: View | null) => void
}

type CommentsView = 'loading' | 'error' | 'empty' | 'list'

const getCommentsView = (commentsState: CommentsState): CommentsView => {
  if (commentsState.status !== 'ready') {
    return commentsState.status
  }

  if (commentsState.comments.length === 0) {
    return 'empty'
  }

  return 'list'
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({
  ref,
  commentsState,
  shownThreads,
  hasMoreThreads,
  replyTargetId,
  onShowMorePress,
  onAuthorPress,
  onRetry,
  onReplyPress,
  onDeletePress,
  onCommentRowRef,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const renderComments = () => {
    switch (getCommentsView(commentsState)) {
      case 'loading':
        return <CommentsSkeleton />
      case 'error':
        return (
          <ErrorState
            title={t('feed.comments.error.title')}
            onRetry={onRetry}
            testID={feedTestIds.comments.error}
          />
        )
      case 'empty':
        return (
          <EmptyState
            iconName="comment"
            title={t('feed.comments.empty.title')}
            message={t('feed.comments.empty.message')}
            testID={feedTestIds.comments.empty}
          />
        )
      case 'list':
        return (
          <View style={styles.list}>
            {shownThreads.map((thread) => (
              <CommentThreadRows
                key={thread.comment.id}
                thread={thread}
                replyTargetId={replyTargetId}
                onAuthorPress={onAuthorPress}
                onReplyPress={onReplyPress}
                onDeletePress={onDeletePress}
                onCommentRowRef={onCommentRowRef}
              />
            ))}
            {hasMoreThreads && (
              <Button
                variant="ghost"
                title={t('feed.comments.showMore')}
                onPress={onShowMorePress}
                style={styles.showMore}
                testID={feedTestIds.comments.showMoreButton}
              />
            )}
          </View>
        )
    }
  }

  return (
    <View ref={ref} collapsable={false}>
      <View style={styles.band} />
      <Text accessibilityRole="header" style={styles.heading}>
        {t('feed.comments.title')}
      </Text>
      {renderComments()}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    band: {
      height: 12,
      backgroundColor: theme.colors.surfaceMuted,
    },
    heading: {
      ...theme.typography.sectionTitle,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xs,
      color: theme.colors.primaryText,
    },
    list: {
      paddingBottom: theme.spacing.xxl,
    },
    showMore: {
      alignSelf: 'flex-start',
      marginLeft: theme.spacing.sm,
    },
  })
