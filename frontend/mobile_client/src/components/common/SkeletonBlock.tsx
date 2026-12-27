import React, { useEffect, useState } from 'react'
import { Animated, DimensionValue, Platform, StyleProp, ViewStyle } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'

type SkeletonBlockRadius = 'none' | keyof Theme['borderRadius']

interface SkeletonBlockProps {
  width: DimensionValue
  height: DimensionValue
  radius?: SkeletonBlockRadius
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

const getBorderRadius = (theme: Theme, radius: SkeletonBlockRadius) => {
  if (radius === 'none') {
    return 0
  }

  return theme.borderRadius[radius]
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
          borderRadius: getBorderRadius(theme, radius),
          backgroundColor: theme.colors.border,
          opacity,
        },
        style,
      ]}
    />
  )
}
