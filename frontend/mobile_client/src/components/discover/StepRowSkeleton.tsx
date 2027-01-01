import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonAvatarWithLines } from '../common/SkeletonAvatarWithLines'
import { SkeletonBlock } from '../common/SkeletonBlock'
import { createStepRowStyle } from './discoverRowStyles'

/** The shape of a StepRow while steps load. */
export const StepRowSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.row}>
      <SkeletonAvatarWithLines
        avatarSize={40}
        firstLine={{ width: '40%', height: 14 }}
        secondLine={{ width: '56%', height: 12 }}
      />
      <View style={styles.text}>
        <SkeletonBlock width="100%" height={14} />
        <SkeletonBlock width="72%" height={14} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: createStepRowStyle(theme),
    text: {
      gap: theme.spacing.sm,
    },
  })
