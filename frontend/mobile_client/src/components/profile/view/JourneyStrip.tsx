import React from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import type { JourneySummary } from '@base/shared-types'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneyCard } from '../../cards/JourneyCard'
import { profileViewTestIds } from './profileViewTestIds'

interface JourneyStripProps {
  journeys: JourneySummary[]
  onJourneyPress: (journeyId: string) => void
}

/** Journey cards side by side, scrolling sideways. */
export const JourneyStrip: React.FC<JourneyStripProps> = ({ journeys, onJourneyPress }) => {
  const styles = useThemedStyles(createStyles)

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.cards}
      testID={profileViewTestIds.journeys}
    >
      {journeys.map((journey) => (
        <JourneyCard
          key={journey.id}
          journey={journey}
          onPress={({ id }) => onJourneyPress(id)}
        />
      ))}
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      gap: theme.spacing.lg,
      paddingTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
  })
