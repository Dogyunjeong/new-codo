import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { getDotDashes, getDottedLine } from './dottedLine'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH, LINE_POSITION_X } from './linePositions'
import { DOTTED_LINE_WIDTH } from './lineStrokes'
import { useMeasuredSize } from './useMeasuredSize'

interface DottedSegmentProps {
  position: LinePosition
  color: string
}

/** The open part of the line, as high as its parent. */
export const DottedSegment: React.FC<DottedSegmentProps> = ({ position, color }) => {
  const { height, onLayout } = useMeasuredSize()
  const { startY, spacing } = getDottedLine(height)

  return (
    <View style={StyleSheet.absoluteFill} onLayout={onLayout}>
      {height > 0 && (
        <Svg width={LINE_GUTTER_WIDTH} height={height}>
          <Path
            d={`M${LINE_POSITION_X[position]} ${startY} V${height}`}
            fill="none"
            stroke={color}
            strokeWidth={DOTTED_LINE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={getDotDashes(spacing)}
          />
        </Svg>
      )}
    </View>
  )
}
