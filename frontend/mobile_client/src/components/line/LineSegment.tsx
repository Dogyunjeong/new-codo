import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import { DottedSegment } from './DottedSegment'
import { DrawnDown } from './DrawnDown'
import type { LineDrawTiming } from './lineDrawTimings'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH } from './linePositions'
import { LINE_WIDTH } from './lineStrokes'
import { SolidSegment } from './SolidSegment'

interface LineSegmentProps {
  from: LinePosition
  to: LinePosition | 'open'
  top: number
  /** Without a height it runs to the bottom of the row. */
  height?: number
  timing?: LineDrawTiming
}

/** The line above or below the marker of a row. */
export const LineSegment: React.FC<LineSegmentProps> = ({ from, to, top, height, timing }) => {
  const { colors } = useTheme()

  const renderLine = () => {
    if (to === 'open') {
      return <DottedSegment position={from} color={colors.primary} />
    }

    return <SolidSegment from={from} to={to} color={colors.primary} strokeWidth={LINE_WIDTH} />
  }

  const renderContent = () => {
    if (timing) {
      return <DrawnDown timing={timing}>{renderLine()}</DrawnDown>
    }

    return renderLine()
  }

  return (
    <View style={[styles.segment, { top }, height === undefined ? styles.toBottom : { height }]}>
      {renderContent()}
    </View>
  )
}

const styles = StyleSheet.create({
  segment: {
    position: 'absolute',
    left: 0,
    width: LINE_GUTTER_WIDTH,
    pointerEvents: 'none',
  },
  toBottom: {
    bottom: 0,
  },
})
