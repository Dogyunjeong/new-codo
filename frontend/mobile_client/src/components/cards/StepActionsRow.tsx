import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardIconButton, ICON_BUTTON_SIDE_SPACE } from './CardIconButton'
import { isStepShareable } from './isStepShareable'
import { StepReactionCounts } from './StepReactionCounts'
import { StepSaveButton } from './StepSaveButton'

interface StepActionsRowProps {
  step: StepDetails
  onLikePress?: (step: StepDetails) => void
  onCommentPress: (step: StepDetails) => void
  onSavePress: (step: StepDetails) => void
  /** A private step has no share button. */
  onSharePress: (step: StepDetails) => void
}

/** The last line of a step in a timeline. It must follow a gap of `md`, which it reaches into. */
export const StepActionsRow: React.FC<StepActionsRowProps> = ({
  step,
  onLikePress,
  onCommentPress,
  onSavePress,
  onSharePress,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.actions}>
      <StepReactionCounts
        step={step}
        onLikePress={onLikePress}
        onCommentPress={onCommentPress}
        likeButtonTestID={testIds.timeline.likeButton(step.id)}
        commentButtonTestID={testIds.timeline.commentButton(step.id)}
      />
      <View style={styles.saveAndShare}>
        <StepSaveButton
          step={step}
          onPress={onSavePress}
          testID={testIds.timeline.saveButton(step.id)}
        />
        {isStepShareable(step) && (
          <CardIconButton
            iconName="share-nodes"
            onPress={() => onSharePress(step)}
            accessibilityLabel={t('common.cards.share')}
            testID={testIds.timeline.shareButton(step.id)}
          />
        )}
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      // The 44px press areas already leave space above the icons.
      marginTop: -theme.spacing.md,
    },
    saveAndShare: {
      flexDirection: 'row',
      marginRight: -ICON_BUTTON_SIDE_SPACE,
    },
  })
