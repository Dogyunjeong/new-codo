import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { SkeletonAvatarWithLines } from '../../common/SkeletonAvatarWithLines'
import { SkeletonBlock } from '../../common/SkeletonBlock'

/** Has the shape of a StepTimelineCard. */
export const JourneyStepSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.step}>
      <SkeletonAvatarWithLines
        avatarSize={32}
        firstLine={{ width: 112, height: 14 }}
        secondLine={{ width: 80, height: 12 }}
      />
      <View style={styles.lines}>
        <SkeletonBlock width="100%" height={14} />
        <SkeletonBlock width="70%" height={14} />
      </View>
      <SkeletonBlock width="100%" height={120} />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    step: {
      gap: theme.spacing.md,
    },
    lines: {
      gap: theme.spacing.sm,
    },
  })
