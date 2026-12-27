import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { useCommentComposer } from '../../../hooks/feed/step-detail/useCommentComposer'
import { useCommentDeletion } from '../../../hooks/feed/step-detail/useCommentDeletion'
import { useScreenReaderAnnouncement } from '../../../hooks/feed/step-detail/useScreenReaderAnnouncement'
import { useShownCommentThreads } from '../../../hooks/feed/step-detail/useShownCommentThreads'
import type { StepDetailData } from '../../../hooks/feed/step-detail/useStepDetail'
import { useStepDetailScroll } from '../../../hooks/feed/step-detail/useStepDetailScroll'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useTheme } from '../../../hooks/useTheme'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { feedTestIds } from '../feedTestIds'
import { CommentComposer } from './CommentComposer'
import { CommentsSection } from './CommentsSection'
import { ScreenReaderAnnouncement } from './ScreenReaderAnnouncement'
import { StepDetailBody } from './StepDetailBody'

interface StepDetailContentProps {
  step: StepDetails
  stepDetail: StepDetailData
}

/** The loaded step, its comments and the field to add one. */
export const StepDetailContent: React.FC<StepDetailContentProps> = ({ step, stepDetail }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { openAuthor } = useStepActions()
  const { commentsState, isRefreshing, refresh, retry } = stepDetail
  const { announcement, announce } = useScreenReaderAnnouncement()
  const { shownThreads, hasMoreThreads, showMoreThreads, showAllThreads } =
    useShownCommentThreads(commentsState)

  const sendComment = async (content: string, parentCommentId?: string) => {
    const sentComment = await stepDetail.sendComment(content, parentCommentId)

    // A reply joins a thread that is already shown; a new comment comes after all others.
    if (!parentCommentId) {
      showAllThreads()
    }

    return sentComment
  }

  const composer = useCommentComposer({ commentsState, sendComment, announce })
  const deletion = useCommentDeletion({
    deleteComment: stepDetail.deleteComment,
    onDeleted: () => announce(t('feed.comments.deleted')),
  })
  const scroll = useStepDetailScroll({
    replyTargetId: composer.replyTarget?.id,
    sentCommentId: composer.sentCommentId,
  })

  return (
    <>
      <ScrollView
        ref={scroll.scrollViewRef}
        style={styles.scrollView}
        onLayout={scroll.handleViewportLayout}
        // Reply and Send work with one press while the keyboard is open.
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={theme.colors.secondaryText}
          />
        }
        testID={feedTestIds.stepDetail.content}
      >
        <View ref={scroll.contentRef} collapsable={false}>
          <StepDetailBody step={step} onCommentPress={scroll.scrollToComments} />
          <CommentsSection
            ref={scroll.commentsSectionRef}
            commentsState={commentsState}
            shownThreads={shownThreads}
            hasMoreThreads={hasMoreThreads}
            replyTargetId={composer.replyTarget?.id}
            onShowMorePress={showMoreThreads}
            onAuthorPress={openAuthor}
            onRetry={retry}
            onReplyPress={composer.startReply}
            onDeletePress={deletion.askToDelete}
            onCommentRowRef={scroll.setCommentRow}
          />
        </View>
      </ScrollView>

      <CommentComposer composer={composer} />
      <ScreenReaderAnnouncement announcement={announcement} />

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
    </>
  )
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
})
