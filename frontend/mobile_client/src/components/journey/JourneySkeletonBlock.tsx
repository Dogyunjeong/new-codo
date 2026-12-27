import React, { useEffect, useState } from 'react'
import { Animated, DimensionValue, Easing, Platform } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { useTheme } from '../../hooks/useTheme'

interface JourneySkeletonBlockProps {
  width: DimensionValue
  height: DimensionValue
  borderRadius?: number
}

const HALF_PULSE_DURATION_MS = 700
const PULSE_LOWEST_OPACITY = 0.5

/** Stands in for a text line or picture while it loads. The area around it announces the loading. */
export const JourneySkeletonBlock: React.FC<JourneySkeletonBlockProps> = ({
  width,
  height,
  borderRadius,
}) => {
  const theme = useTheme()
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (isReducedMotion) {
      return
    }

    const pulseSettings = {
      duration: HALF_PULSE_DURATION_MS,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: Platform.OS !== 'web',
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: PULSE_LOWEST_OPACITY, ...pulseSettings }),
        Animated.timing(opacity, { toValue: 1, ...pulseSettings }),
      ]),
    )

    pulse.start()

    return () => pulse.stop()
  }, [isReducedMotion, opacity])

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: borderRadius ?? theme.borderRadius.md,
        backgroundColor: theme.colors.border,
        opacity,
      }}
    />
  )
}
