import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { SkeletonAvatarWithLines } from '../common/SkeletonAvatarWithLines'

/** The shape of a PersonRow while people load. */
export const PersonRowSkeleton: React.FC = () => {
  const styles = useThemedStyles(createStyles)

  return (
    <SkeletonAvatarWithLines
      avatarSize={40}
      firstLine={{ width: '48%', height: 14 }}
      secondLine={{ width: '64%', height: 12 }}
      style={styles.row}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
  })
