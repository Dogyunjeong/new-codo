import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from './SkeletonBlock'

/** The shape of a PersonRow while people load. */
export const PersonRowSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <SkeletonBlock width={40} height={40} isRound />
      <View style={styles.texts}>
        <SkeletonBlock width="48%" height={14} />
        <SkeletonBlock width="64%" height={12} />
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
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    texts: {
      flex: 1,
      gap: theme.spacing.sm,
    },
  })
