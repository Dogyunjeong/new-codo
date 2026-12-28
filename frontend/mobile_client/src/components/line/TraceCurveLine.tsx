import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useTheme } from '../../hooks/useTheme'
import { QUIET_LINE_WIDTH } from './lineStrokes'
import { TRACE_CURVE_HEIGHT } from './traceCurve'

interface TraceCurveLineProps {
  path: string
  width: number
}

/** Leads from a step to the person in the row below the trace who related to it. */
export const TraceCurveLine: React.FC<TraceCurveLineProps> = ({ path, width }) => {
  const { colors } = useTheme()

  return (
    <View style={styles.curve}>
      <Svg width={width} height={TRACE_CURVE_HEIGHT}>
        <Path
          d={path}
          fill="none"
          stroke={colors.secondaryText}
          strokeWidth={QUIET_LINE_WIDTH}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  )
}

const styles = StyleSheet.create({
  curve: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
})
