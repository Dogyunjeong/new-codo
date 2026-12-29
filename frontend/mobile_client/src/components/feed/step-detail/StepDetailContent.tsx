import type { StepOnLine } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useAddStepModal } from '../../../contexts/AddStepModalContext'
import { useAuth } from '../../../contexts/AuthContext'
import { useCommentComposer } from '../../../hooks/feed/step-detail/useCommentComposer'
import { useCommentDeletion } from '../../../hooks/feed/step-detail/useCommentDeletion'
import { type ModalTurn, useHoldModalTurn } from '../../../hooks/feed/step-detail/useModalTurn'
import { useScreenReaderAnnouncement } from '../../../hooks/feed/step-detail/useScreenReaderAnnouncement'
import { useShownCommentThreads } from '../../../hooks/feed/step-detail/useShownCommentThreads'
import type { StepDetailData } from '../../../hooks/feed/step-detail/useStepDetail'
import { useStepDetailScroll } from '../../../hooks/feed/step-detail/useStepDetailScroll'
import { useRelatedSteps } from '../../../hooks/feed/useRelatedSteps'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { getCardListBackgroundColor } from '../../cards/cardColors'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { RelatedStepsSheet } from '../../related-steps'
import { feedTestIds } from '../feedTestIds'
import { CommentComposer } from './CommentComposer'
import { CommentsSection } from './CommentsSection'
import { getRelatedStepListItem } from './relatedStepListItems'
import { ScreenReaderAnnouncement } from './ScreenReaderAnnouncement'
import { StepDetailCard } from './StepDetailCard'
import { StepsAroundCard } from './StepsAroundCard'

interface StepDetailContentProps {
  step: StepOnLine
  stepDetail: StepDetailData
  modalTurn: ModalTurn
}

/** The loaded step, its comments and the field to add one. */
export const StepDetailContent: React.FC<StepDetailContentProps> = ({
  step,
  stepDetail,
  modalTurn,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const { user } = useAuth()
  const isOwnStep = step.author.userId === user?.userId
  const { openAuthor, openStep, relateToStep } = useStepActions()
  const { showModal } = useAddStepModal()
  const relatedStepsSheet = useRelatedSteps()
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

  useHoldModalTurn(modalTurn, relatedStepsSheet.isOpen || deletion.isDialogVisible)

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
        <View ref={scroll.contentRef} collapsable={false} style={styles.cards}>
          <StepDetailCard
            step={step}
            isOwnStep={isOwnStep}
            onCommentPress={scroll.scrollToComments}
            onRelatePress={() => modalTurn.openInTurn(() => relateToStep(step.id))}
            onRelatedStepsPress={() =>
              modalTurn.openInTurn(() => relatedStepsSheet.openRelatedSteps(step.id))
            }
          />
          <StepsAroundCard
            step={step}
            isOwnStep={isOwnStep}
            onAddNextStepPress={() =>
              modalTurn.openInTurn(() => showModal({ journeyId: step.journey?.journeyId }))
            }
          />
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
            onDeletePress={(comment) => modalTurn.openInTurn(() => deletion.askToDelete(comment))}
            onCommentRowRef={scroll.setCommentRow}
          />
        </View>
      </ScrollView>

      <CommentComposer composer={composer} />
      <ScreenReaderAnnouncement announcement={announcement} />
      <RelatedStepsSheet
        isVisible={relatedStepsSheet.isOpen}
        relatedSteps={relatedStepsSheet.relatedSteps.map(getRelatedStepListItem)}
        isLoading={relatedStepsSheet.isLoading}
        hasFailed={relatedStepsSheet.hasFailed}
        onRetry={relatedStepsSheet.reloadRelatedSteps}
        onStepPress={openStep}
        onClose={relatedStepsSheet.closeRelatedSteps}
      />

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

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    scrollView: {
      flex: 1,
      backgroundColor: getCardListBackgroundColor(theme),
    },
    cards: {
      gap: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
  })
