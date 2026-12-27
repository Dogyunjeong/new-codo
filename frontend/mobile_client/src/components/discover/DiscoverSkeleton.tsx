import React from 'react'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SectionBand } from '../common/SectionBand'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { SkeletonLoadingArea } from '../common/SkeletonLoadingArea'
import { ExploreJourneyCardSkeleton } from './ExploreJourneyCardSkeleton'
import { PersonRowSkeleton } from './PersonRowSkeleton'

export const DiscoverSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonLoadingArea testID={testIds.common.loadingIndicator} style={styles.sections}>
      <View style={styles.title}>
        <SkeletonBlock width={152} height={20} />
      </View>
      <View style={styles.cards}>
        <ExploreJourneyCardSkeleton />
        <ExploreJourneyCardSkeleton />
      </View>
      <SectionBand />
      <View style={styles.title}>
        <SkeletonBlock width={128} height={20} />
      </View>
      <PersonRowSkeleton />
      <PersonRowSkeleton />
      <PersonRowSkeleton />
    </SkeletonLoadingArea>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // The second card runs off the side, like the loaded ones do.
    sections: {
      flex: 1,
      overflow: 'hidden',
    },
    title: {
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    cards: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
      paddingHorizontal: theme.spacing.lg,
    },
  })
