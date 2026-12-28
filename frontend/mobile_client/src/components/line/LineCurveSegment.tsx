import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../../hooks/useTheme'
import { getQuietCurve } from './linePaths'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH } from './linePositions'
import type { LineCurve } from './lineRowTypes'
import { QUIET_LINE_WIDTH } from './lineStrokes'
import { SolidSegment } from './SolidSegment'

interface LineCurveSegmentProps {
  curve: LineCurve
  position: LinePosition
  /** False when the line only starts in the next row. */
  isMeetingLine: boolean
}

const CURVE_HEIGHT = 44

/** Another person's curve. It runs level with the middle of the row, where the words are. */
export const LineCurveSegment: React.FC<LineCurveSegmentProps> = ({
  curve,
  position,
  isMeetingLine,
}) => {
  const { colors } = useTheme()
  const { path, levelY } = getQuietCurve(curve, position, isMeetingLine)
  const isRunningToNextRow = curve === 'joins' && !isMeetingLine

  return (
    <>
      <View style={[styles.fromMiddle, { marginTop: -levelY }]}>
        <Svg width={LINE_GUTTER_WIDTH} height={CURVE_HEIGHT}>
          <Path
            d={path}
            fill="none"
            stroke={colors.secondaryText}
            strokeWidth={QUIET_LINE_WIDTH}
            strokeLinecap="round"
          />
        </Svg>
      </View>
      {isRunningToNextRow && (
        <View style={[styles.fromMiddle, styles.toBottom, { marginTop: CURVE_HEIGHT - levelY }]}>
          <SolidSegment
            from={position}
            to={position}
            color={colors.secondaryText}
            strokeWidth={QUIET_LINE_WIDTH}
          />
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  fromMiddle: {
    position: 'absolute',
    top: '50%',
    left: 0,
    width: LINE_GUTTER_WIDTH,
    pointerEvents: 'none',
  },
  toBottom: {
    bottom: 0,
  },
})
