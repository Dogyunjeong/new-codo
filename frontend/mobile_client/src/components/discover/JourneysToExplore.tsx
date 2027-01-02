import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useOpenDiscoverItem } from '../../hooks/discover/useOpenDiscoverItem'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { DiscoverSectionTitle } from './DiscoverSectionTitle'
import { discoverTestIds } from './discoverTestIds'
import type { JourneyWithOwner } from './discoverTypes'
import { ExploreJourneyCard } from './ExploreJourneyCard'

interface JourneysToExploreProps {
  journeys: JourneyWithOwner[]
  hasBandAbove: boolean
}

export const JourneysToExplore: React.FC<JourneysToExploreProps> = ({ journeys, hasBandAbove }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const { openJourney } = useOpenDiscoverItem()

  return (
    <View>
      <DiscoverSectionTitle title={t('discover.sections.journeys')} hasBandAbove={hasBandAbove} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cards}
      >
        {journeys.map(({ journey, owner }) => (
          <ExploreJourneyCard
            key={journey.id}
            testID={discoverTestIds.journey(journey.id)}
            journey={journey}
            owner={owner}
            onPress={() => openJourney(journey.id)}
          />
        ))}
      </ScrollView>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    cards: {
      gap: theme.spacing.lg,
      paddingTop: theme.spacing.xs,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.lg,
    },
  })
