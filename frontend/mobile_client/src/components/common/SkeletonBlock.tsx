import React, { useEffect, useState } from 'react'
import { Animated, DimensionValue, Platform, StyleProp, ViewStyle } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'

interface SkeletonBlockProps {
  width: DimensionValue
  height: DimensionValue
  radius?: keyof Theme['borderRadius']
  /** Keeps the block from pulsing. */
  isStill?: boolean
  style?: StyleProp<ViewStyle>
}

const HALF_PULSE_DURATION_MS = 700
const FADED_OPACITY = 0.5

const createPulse = (opacity: Animated.Value) => {
  const pulseSettings = {
    duration: HALF_PULSE_DURATION_MS,
    useNativeDriver: Platform.OS !== 'web',
    // An endless interaction would make lists wait before they render more rows.
    isInteraction: false,
  }

  return Animated.loop(
    Animated.sequence([
      Animated.timing(opacity, { toValue: FADED_OPACITY, ...pulseSettings }),
      Animated.timing(opacity, { toValue: 1, ...pulseSettings }),
    ]),
  )
}

/** A grey shape that stands in for content while it loads. SkeletonLoadingArea tells screen readers. */
export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width,
  height,
  radius = 'md',
  isStill = false,
  style,
}) => {
  const theme = useTheme()
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (isStill || isReducedMotion) {
      return
    }

    const pulse = createPulse(opacity)
    pulse.start()

    return () => pulse.stop()
  }, [isStill, isReducedMotion, opacity])

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: theme.borderRadius[radius],
          backgroundColor: theme.colors.border,
          opacity,
        },
        style,
      ]}
    />
  )
}
