import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'

/** The shape of an ExploreJourneyCard while journeys load. */
export const ExploreJourneyCardSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.card}>
      <SkeletonBlock width="100%" height={144} />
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
      width: 240,
      flexShrink: 0,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    body: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
  })
