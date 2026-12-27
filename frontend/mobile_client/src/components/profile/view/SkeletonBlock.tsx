import React from 'react'
import { DimensionValue, StyleSheet, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

interface SkeletonBlockProps {
  width: DimensionValue
  height: number
  isRound?: boolean
}

/** Holds the place of a text or picture that is still loading. */
export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width,
  height,
  isRound = false,
}) => {
  const styles = useThemedStyles(createStyles)

  return <View style={[styles.block, isRound && styles.round, { width, height }]} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    block: {
      borderRadius: theme.borderRadius.md,
      backgroundColor: theme.colors.border,
    },
    round: {
      borderRadius: theme.borderRadius.full,
    },
  })
