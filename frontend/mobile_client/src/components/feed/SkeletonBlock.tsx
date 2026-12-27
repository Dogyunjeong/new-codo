import React, { useEffect, useState } from 'react'
import { Animated, DimensionValue, Easing, Platform, StyleProp, ViewStyle } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { useTheme } from '../../hooks/useTheme'

interface SkeletonBlockProps {
  width: DimensionValue
  height: DimensionValue
  borderRadius?: number
  style?: StyleProp<ViewStyle>
}

const HALF_PULSE_DURATION_MS = 700
const DIMMED_OPACITY = 0.5

const createPulse = (opacity: Animated.Value) => {
  const pulseSettings = {
    duration: HALF_PULSE_DURATION_MS,
    easing: Easing.inOut(Easing.ease),
    useNativeDriver: Platform.OS !== 'web',
    // An endless interaction would make lists wait before they render more rows.
    isInteraction: false,
  }

  return Animated.loop(
    Animated.sequence([
      Animated.timing(opacity, { toValue: DIMMED_OPACITY, ...pulseSettings }),
      Animated.timing(opacity, { toValue: 1, ...pulseSettings }),
    ]),
  )
}

/** A grey shape that stands in for content while it loads. */
export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width,
  height,
  borderRadius,
  style,
}) => {
  const theme = useTheme()
  const isReducedMotion = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(1))

  useEffect(() => {
    if (isReducedMotion) {
      return
    }

    const pulse = createPulse(opacity)
    pulse.start()

    return () => pulse.stop()
  }, [isReducedMotion, opacity])

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: borderRadius ?? theme.borderRadius.md,
          backgroundColor: theme.colors.border,
          opacity,
        },
        style,
      ]}
    />
  )
}
