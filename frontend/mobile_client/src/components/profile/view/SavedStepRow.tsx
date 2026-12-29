import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepCard } from '../../cards/StepCard'
import { profileViewTestIds } from './profileViewTestIds'
import { StepRowProps } from './stepRowActions'

/** A saved step of someone else, as the same card as on Home. Its menu takes it out of Saved. */
export const SavedStepRow: React.FC<StepRowProps> = ({ step, actions }) => {
  const styles = useThemedStyles(createStyles)
  const { author, journey, inspiredBy } = step
  const openStep = () => actions.onStepPress(step.id)

  return (
    <View style={styles.row} testID={profileViewTestIds.stepRow(step.id)}>
      <StepCard
        step={step}
        onPress={openStep}
        onPhotoPress={openStep}
        onCommentPress={openStep}
        onAuthorPress={() => actions.onAuthorPress(author.userId)}
        onJourneyPress={journey ? () => actions.onJourneyPress(journey.journeyId) : undefined}
        onInspiredByPress={inspiredBy ? () => actions.onStepPress(inspiredBy.stepId) : undefined}
        onLinkPress={actions.onLinkPress}
        onLikePress={actions.onLikePress}
        onRelatePress={actions.onRelatePress}
        onMorePress={actions.onMorePress}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      paddingTop: theme.spacing.xxl,
      paddingHorizontal: theme.spacing.lg,
    },
  })
