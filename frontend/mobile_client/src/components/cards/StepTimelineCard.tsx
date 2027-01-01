import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { StepActionsRow } from './StepActionsRow'
import { StepBody } from './StepBody'
import { StepTimelineCardHeader } from './StepTimelineCardHeader'

interface StepTimelineCardProps {
  step: StepDetails
  /** Opens the step, from its text or a photo */
  onPress: (step: StepDetails) => void
  onLinkPress: (step: StepDetails) => void
  /** Without it the heart is only a count. */
  onLikePress?: (step: StepDetails) => void
  onCommentPress: (step: StepDetails) => void
  onSavePress: (step: StepDetails) => void
  onSharePress: (step: StepDetails) => void
  onMorePress: (step: StepDetails) => void
}

/** A step in the timeline of a profile, where the author is already known. */
export const StepTimelineCard: React.FC<StepTimelineCardProps> = ({
  step,
  onPress,
  onLinkPress,
  onLikePress,
  onCommentPress,
  onSavePress,
  onSharePress,
  onMorePress,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.card} testID={testIds.timeline.stepCard(step.id)}>
      <StepTimelineCardHeader step={step} onMorePress={onMorePress} />
      <StepBody step={step} onPress={() => onPress(step)} onLinkPress={() => onLinkPress(step)} />
      <StepActionsRow
        step={step}
        onLikePress={onLikePress}
        onCommentPress={onCommentPress}
        onSavePress={onSavePress}
        onSharePress={onSharePress}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.md,
    },
  })
