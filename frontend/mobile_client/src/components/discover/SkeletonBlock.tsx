import React, { useEffect, useState } from 'react'
import { Animated, DimensionValue, Platform, StyleSheet } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface SkeletonBlockProps {
  width: DimensionValue
  height: number
  isRound?: boolean
}

const HALF_PULSE_DURATION_MS = 700
const FADED_OPACITY = 0.5

/** A grey stand-in for something that is still loading. The view around it tells screen readers. */
export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width,
  height,
  isRound = false,
}) => {
  const styles = useThemedStyles(createStyles)
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (isReducedMotion) {
      return
    }

    const pulseSettings = {
      duration: HALF_PULSE_DURATION_MS,
      useNativeDriver: Platform.OS !== 'web',
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: FADED_OPACITY, ...pulseSettings }),
        Animated.timing(opacity, { toValue: 1, ...pulseSettings }),
      ]),
    )

    pulse.start()

    return () => pulse.stop()
  }, [isReducedMotion, opacity])

  return (
    <Animated.View style={[styles.block, isRound && styles.round, { width, height, opacity }]} />
  )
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
