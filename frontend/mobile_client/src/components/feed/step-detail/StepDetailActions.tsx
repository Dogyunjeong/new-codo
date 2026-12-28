import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useAuth } from '../../../contexts/AuthContext'
import { useStepActions } from '../../../hooks/feed/useStepActions'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { CardIconButton } from '../../cards/CardIconButton'
import { isStepShareable } from '../../cards/isStepShareable'
import { StepReactionCounts } from '../../cards/StepReactionCounts'
import { StepRelateButton } from '../../cards/StepRelateButton'
import { feedTestIds } from '../feedTestIds'

interface StepDetailActionsProps {
  step: StepDetails
  onCommentPress: () => void
}

/** Saving and relating are for other people's steps only. */
export const StepDetailActions: React.FC<StepDetailActionsProps> = ({ step, onCommentPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { user } = useAuth()
  const { toggleStepLiked, toggleStepSaved, shareStep, relateToStep } = useStepActions()
  const isOwnStep = step.author.userId === user?.userId

  return (
    <View style={styles.actions}>
      <StepReactionCounts
        step={step}
        onLikePress={() => toggleStepLiked(step)}
        onCommentPress={onCommentPress}
        likeButtonTestID={feedTestIds.stepDetail.likeButton}
        commentButtonTestID={feedTestIds.stepDetail.commentButton}
      />
      {!isOwnStep && (
        <CardIconButton
          iconName="bookmark"
          isIconFilled={step.isSavedByMe}
          onPress={() => toggleStepSaved(step)}
          accessibilityLabel={t('feed.stepDetail.save')}
          isSelected={step.isSavedByMe}
          testID={feedTestIds.stepDetail.saveButton}
        />
      )}
      {isStepShareable(step) && (
        <CardIconButton
          iconName="share-nodes"
          onPress={() => shareStep(step)}
          accessibilityLabel={t('feed.stepDetail.share')}
          testID={feedTestIds.stepDetail.shareButton}
        />
      )}
      {!isOwnStep && (
        <View style={styles.relate}>
          <StepRelateButton stepId={step.id} onPress={() => relateToStep(step.id)} />
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    actions: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
    },
    relate: {
      marginLeft: 'auto',
    },
  })
