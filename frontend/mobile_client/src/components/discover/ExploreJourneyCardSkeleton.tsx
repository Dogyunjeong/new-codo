import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'
import {
  createExploreJourneyCardStyle,
  EXPLORE_JOURNEY_COVER_HEIGHT,
} from './exploreJourneyCardStyles'

/** The shape of an ExploreJourneyCard while journeys load. */
export const ExploreJourneyCardSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.card}>
      <SkeletonBlock width="100%" height={EXPLORE_JOURNEY_COVER_HEIGHT} />
      <View style={styles.body}>
        <SkeletonBlock width="80%" height={16} />
        <SkeletonBlock width="48%" height={12} />
        <SkeletonBlock width="92%" height={12} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      ...createExploreJourneyCardStyle(theme),
      flexShrink: 0,
    },
    body: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
  })
