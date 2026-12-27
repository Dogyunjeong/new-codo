import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneySkeletonBlock } from '../JourneySkeletonBlock'

/** Has the shape of a StepTimelineCard. */
export const JourneyStepSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.step}>
      <View style={styles.header}>
        <JourneySkeletonBlock width={32} height={32} borderRadius={16} />
        <View style={styles.lines}>
          <JourneySkeletonBlock width={112} height={14} />
          <JourneySkeletonBlock width={80} height={12} />
        </View>
      </View>
      <View style={styles.lines}>
        <JourneySkeletonBlock width="100%" height={14} />
        <JourneySkeletonBlock width="70%" height={14} />
      </View>
      <JourneySkeletonBlock width="100%" height={120} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    step: {
      gap: theme.spacing.md,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    lines: {
      gap: theme.spacing.sm,
    },
  })
