import React, { PropsWithChildren } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle } from 'react-native-reanimated'
import type { LineDrawTiming } from './lineDrawTimings'
import { useLineDrawProgress } from './useLineDrawProgress'
import { useMeasuredSize } from './useMeasuredSize'

interface DrawnDownProps extends PropsWithChildren {
  timing: LineDrawTiming
}

/** Uncovers a piece of the line from top to bottom. */
export const DrawnDown: React.FC<DrawnDownProps> = ({ timing, children }) => {
  const { height, onLayout } = useMeasuredSize()
  const progress = useLineDrawProgress(timing)
  const uncoveredStyle = useAnimatedStyle(() => ({ height: height * progress.value }))

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
      <Animated.View style={[styles.uncovered, uncoveredStyle]}>
        <View style={{ height }}>{children}</View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  uncovered: {
    overflow: 'hidden',
  },
})
