import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonBlock } from '../../common/SkeletonBlock'

export const StepSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.step}>
      <View style={styles.header}>
        <SkeletonBlock isStill width={32} height={32} radius="full" />
        <View style={styles.texts}>
          <SkeletonBlock isStill width={96} height={14} />
          <SkeletonBlock isStill width={72} height={12} />
        </View>
      </View>
      <SkeletonBlock isStill width="92%" height={14} />
      <SkeletonBlock isStill width="100%" height={192} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    step: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xxxl,
    },
    texts: {
      gap: theme.spacing.xs,
    },
  })
