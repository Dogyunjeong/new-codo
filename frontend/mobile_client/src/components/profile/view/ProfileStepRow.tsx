import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepTimelineCard } from '../../cards/StepTimelineCard'
import { profileViewTestIds } from './profileViewTestIds'
import { StepExtras } from './StepExtras'
import { StepRowProps } from './stepRowActions'

/** A step of the person whose profile this is. */
export const ProfileStepRow: React.FC<StepRowProps> = ({ step, actions }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row} testID={profileViewTestIds.stepRow(step.id)}>
      <StepTimelineCard
        step={step}
        onPress={({ id }) => actions.onStepPress(id)}
        onPhotoPress={({ id }) => actions.onStepPress(id)}
        onCommentPress={({ id }) => actions.onStepPress(id)}
        onLikePress={actions.onLikePress}
        onSavePress={actions.onSavePress}
        onSharePress={actions.onSharePress}
        onMorePress={actions.onMorePress}
      />
      <StepExtras
        step={step}
        onJourneyPress={actions.onJourneyPress}
        onInspirationPress={actions.onStepPress}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.lg,
    },
  })
