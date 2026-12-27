import React from 'react'
import { DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonBlock } from './SkeletonBlock'

interface SkeletonLine {
  width: DimensionValue
  height: number
}

interface SkeletonAvatarWithLinesProps {
  /** The lines stand closer to the small avatar (32) than to the large one (40). */
  avatarSize: 32 | 40
  firstLine: SkeletonLine
  secondLine: SkeletonLine
  style?: StyleProp<ViewStyle>
}

/** A round picture with two lines of text beside it, like the author of a step. */
export const SkeletonAvatarWithLines: React.FC<SkeletonAvatarWithLinesProps> = ({
  avatarSize,
  firstLine,
  secondLine,
  style,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={[styles.row, avatarSize === 32 && styles.smallAvatarRow, style]}>
      <SkeletonBlock width={avatarSize} height={avatarSize} radius="full" />
      <View style={styles.lines}>
        <SkeletonBlock width={firstLine.width} height={firstLine.height} />
        <SkeletonBlock width={secondLine.width} height={secondLine.height} />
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
    },
    smallAvatarRow: {
      gap: theme.spacing.sm,
    },
    lines: {
      flex: 1,
      gap: theme.spacing.sm,
    },
  })
