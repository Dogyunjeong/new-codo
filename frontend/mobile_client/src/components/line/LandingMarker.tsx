import React, { PropsWithChildren } from 'react'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import type { LineDrawTiming } from './lineDrawTimings'
import { useLineDrawProgress } from './useLineDrawProgress'

interface LandingMarkerProps extends PropsWithChildren {
  timing: LineDrawTiming
}

/** Grows a marker onto the line. */
export const LandingMarker: React.FC<LandingMarkerProps> = ({ timing, children }) => {
  const progress = useLineDrawProgress(timing)
  const landingStyle = useAnimatedStyle(() => ({ transform: [{ scale: progress.value }] }))

  return <Animated.View style={landingStyle}>{children}</Animated.View>
}
