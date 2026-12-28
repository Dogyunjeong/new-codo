import React from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '../../hooks/useTheme'
import { getFoldBeads } from './getFoldBeads'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH, LINE_POSITION_X } from './linePositions'
import { useMeasuredSize } from './useMeasuredSize'

interface FoldBeadsProps {
  position: LinePosition
  stepsCount: number
}

/** The beads of a fold, spread over the height of its row. */
export const FoldBeads: React.FC<FoldBeadsProps> = ({ position, stepsCount }) => {
  const { colors } = useTheme()
  const { height, onLayout } = useMeasuredSize()
  const { radius, ys } = getFoldBeads(stepsCount, height)

  return (
    <View aria-hidden style={styles.beads} onLayout={onLayout}>
      {height > 0 && (
        <Svg width={LINE_GUTTER_WIDTH} height={height}>
          {ys.map((y) => (
            <Circle key={y} cx={LINE_POSITION_X[position]} cy={y} r={radius} fill={colors.primary} />
          ))}
        </Svg>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  beads: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: LINE_GUTTER_WIDTH,
    pointerEvents: 'none',
  },
})
