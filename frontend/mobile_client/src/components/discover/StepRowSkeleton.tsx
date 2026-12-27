import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from './SkeletonBlock'

/** The shape of a StepRow while steps load. */
export const StepRowSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <View style={styles.author}>
        <SkeletonBlock width={40} height={40} isRound />
        <View style={styles.authorTexts}>
          <SkeletonBlock width="40%" height={14} />
          <SkeletonBlock width="56%" height={12} />
        </View>
      </View>
      <View style={styles.text}>
        <SkeletonBlock width="100%" height={14} />
        <SkeletonBlock width="72%" height={14} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      gap: theme.spacing.md,
      padding: theme.spacing.lg,
    },
    author: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    authorTexts: {
      flex: 1,
      gap: theme.spacing.sm,
    },
    text: {
      gap: theme.spacing.sm,
    },
  })
