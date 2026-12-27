import React from 'react'
import { StyleSheet, View } from 'react-native'
import type { StepDetails } from '@base/shared-types'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { StepHashtags } from '../../cards/StepHashtags'
import { StepInspiredBy } from '../../cards/StepInspiredBy'
import { StepJourneyLine } from '../../cards/StepJourneyLine'

interface StepExtrasProps {
  step: StepDetails
  onJourneyPress: (journeyId: string) => void
  onInspirationPress: (stepId: string) => void
}

/** What the shared timeline card leaves out: hashtags, the journey and the inspiring step. */
export const StepExtras: React.FC<StepExtrasProps> = ({
  step,
  onJourneyPress,
  onInspirationPress,
}) => {
  const styles = useThemedStyles(createStyles)
  const { hashtags, journey, inspiredBy } = step

  if (hashtags.length === 0 && !journey && !inspiredBy) {
    return null
  }

  return (
    <View style={styles.extras}>
      <StepHashtags hashtags={hashtags} />
      {journey && (
        <StepJourneyLine journey={journey} onPress={() => onJourneyPress(journey.journeyId)} />
      )}
      {inspiredBy && (
        <StepInspiredBy
          inspiredBy={inspiredBy}
          onPress={() => onInspirationPress(inspiredBy.stepId)}
        />
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    extras: {
      gap: theme.spacing.md,
    },
  })
