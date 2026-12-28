import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { BEND_PATH_HEIGHT, getBendPath } from './linePaths'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH } from './linePositions'
import { ROW_OVERLAP } from './lineStrokes'

interface SolidSegmentProps {
  from: LinePosition
  to: LinePosition
  color: string
  strokeWidth: number
}

/** A drawn piece of the line, as high as its parent whatever that height is. */
export const SolidSegment: React.FC<SolidSegmentProps> = ({ from, to, color, strokeWidth }) => (
  <View style={styles.segment}>
    <Svg
      width={LINE_GUTTER_WIDTH}
      height="100%"
      viewBox={`0 0 ${LINE_GUTTER_WIDTH} ${BEND_PATH_HEIGHT}`}
      preserveAspectRatio="none"
    >
      <Path
        d={getBendPath(from, to)}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        vectorEffect="non-scaling-stroke"
      />
    </Svg>
  </View>
)

const styles = StyleSheet.create({
  segment: {
    position: 'absolute',
    top: -ROW_OVERLAP,
    bottom: -ROW_OVERLAP,
    left: 0,
    width: LINE_GUTTER_WIDTH,
  },
})
