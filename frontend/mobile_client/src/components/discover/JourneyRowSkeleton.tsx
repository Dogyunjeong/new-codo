import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from '../common/SkeletonBlock'

/** The shape of a JourneyRow while journeys load. */
export const JourneyRowSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <SkeletonBlock width={64} height={64} />
      <View style={styles.texts}>
        <SkeletonBlock width="84%" height={14} />
        <SkeletonBlock width="56%" height={12} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 80,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    texts: {
      flex: 1,
      gap: theme.spacing.sm,
    },
  })
