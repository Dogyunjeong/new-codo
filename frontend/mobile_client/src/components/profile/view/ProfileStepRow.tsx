import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepInspiredBy } from '../../cards/StepInspiredBy'
import { StepTimelineCard } from '../../cards/StepTimelineCard'
import { profileViewTestIds } from './profileViewTestIds'
import { StepRowProps } from './stepRowActions'

interface ProfileStepRowProps extends StepRowProps {
  /** Adds the step that this one relates to */
  isInspirationShown?: boolean
}

/** A step of the person whose profile this is. */
export const ProfileStepRow: React.FC<ProfileStepRowProps> = ({
  step,
  actions,
  isInspirationShown = false,
}) => {
  const styles = useThemedStyles(createStyles)

  const openInspiration = () => {
    if (step.inspiredBy) {
      actions.onStepPress(step.inspiredBy.stepId)
    }
  }

  return (
    <View style={styles.row} testID={profileViewTestIds.stepRow(step.id)}>
      <StepTimelineCard
        step={step}
        onPress={({ id }) => actions.onStepPress(id)}
        onPhotoPress={({ id }) => actions.onStepPress(id)}
        onCommentPress={({ id }) => actions.onStepPress(id)}
        onLinkPress={actions.onLinkPress}
        onLikePress={actions.onLikePress}
        onSavePress={actions.onSavePress}
        onSharePress={actions.onSharePress}
        onMorePress={actions.onMorePress}
      />
      {isInspirationShown && step.inspiredBy && (
        <StepInspiredBy inspiredBy={step.inspiredBy} onPress={openInspiration} />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
  })
