import React, { PropsWithChildren } from 'react'
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { LineGutter } from './LineGutter'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH } from './linePositions'
import type { LineCurve, LineEntrance, LineExit, LineMarkerKind } from './lineRowTypes'

export interface LineRowProps extends PropsWithChildren {
  /** Where the line comes in, and where the marker sits. */
  position: LinePosition
  /** The line above the marker. A row without a marker has only the line of `leaves`. */
  enters?: LineEntrance
  /** The line below the marker. Runs straight on when left out. */
  leaves?: LineExit
  marker?: LineMarkerKind
  /** From the top of the row to the middle of the marker. */
  markerTop?: number
  /** Runs level with the middle of the row, so it belongs in a row without a marker. */
  curve?: LineCurve
  /** For a just added step: its marker lands on the line and the line runs on. */
  isDrawnIn?: boolean
  /** For the row above a just added step: its line first runs down to the new step. */
  isDrawnToNext?: boolean
  style?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  testID?: string
}

const DEFAULT_MARKER_TOP = 10

/**
 * One row of the open line, with its words to the right of the line. Rows go
 * directly below each other: room between them is padding inside a row.
 */
export const LineRow: React.FC<LineRowProps> = ({
  position,
  enters = 'solid',
  leaves = position,
  marker,
  markerTop = DEFAULT_MARKER_TOP,
  curve,
  isDrawnIn = false,
  isDrawnToNext = false,
  style,
  contentStyle,
  testID,
  children,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View testID={testID} style={style}>
      <LineGutter
        position={position}
        enters={enters}
        leaves={leaves}
        marker={marker}
        markerTop={markerTop}
        curve={curve}
        isDrawnIn={isDrawnIn}
        isDrawnToNext={isDrawnToNext}
      />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      // Lets touches beside the words reach an avatar on the line.
      pointerEvents: 'box-none',
      paddingLeft: LINE_GUTTER_WIDTH,
      paddingRight: theme.spacing.lg,
    },
  })
