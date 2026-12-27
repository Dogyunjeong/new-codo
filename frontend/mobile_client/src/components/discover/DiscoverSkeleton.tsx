import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ExploreJourneyCardSkeleton } from './ExploreJourneyCardSkeleton'
import { PersonRowSkeleton } from './PersonRowSkeleton'
import { SkeletonBlock } from './SkeletonBlock'

export const DiscoverSkeleton: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View
      testID={testIds.common.loadingIndicator}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('common.loading')}
      aria-busy
      style={styles.sections}
    >
      <View style={styles.title}>
        <SkeletonBlock width={152} height={20} />
      </View>
      <View style={styles.cards}>
        <ExploreJourneyCardSkeleton />
        <ExploreJourneyCardSkeleton />
      </View>
      <View style={styles.band} />
      <View style={styles.title}>
        <SkeletonBlock width={128} height={20} />
      </View>
      <PersonRowSkeleton />
      <PersonRowSkeleton />
      <PersonRowSkeleton />
    </View>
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
    band: {
      height: 12,
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
