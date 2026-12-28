import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import type { LinePosition } from '../line'
import { LINE_GUTTER_WIDTH } from '../line/linePositions'
import { QUIET_LINE_WIDTH } from '../line/lineStrokes'
import { SolidSegment } from '../line/SolidSegment'

interface QuietLineProps {
  position: LinePosition
}

/** Another person's grey line, running down to a journey's first step. */
export const QuietLine: React.FC<QuietLineProps> = ({ position }) => {
  const { colors } = useTheme()

  return (
    <View aria-hidden style={styles.gutter}>
      <SolidSegment
        from={position}
        to={position}
        color={colors.secondaryText}
        strokeWidth={QUIET_LINE_WIDTH}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  gutter: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: LINE_GUTTER_WIDTH,
    pointerEvents: 'none',
  },
})
