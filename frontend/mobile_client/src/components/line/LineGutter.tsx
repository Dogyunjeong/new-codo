import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import { LandingMarker } from './LandingMarker'
import { LineCurveSegment } from './LineCurveSegment'
import { getLineDrawTimings } from './lineDrawTimings'
import { LineMarker } from './LineMarker'
import type { LinePosition } from './linePositions'
import { LINE_GUTTER_WIDTH, LINE_POSITION_X } from './linePositions'
import type { LineCurve, LineEntrance, LineExit, LineMarkerKind } from './lineRowTypes'
import { LineSegment } from './LineSegment'

interface LineGutterProps {
  position: LinePosition
  enters: LineEntrance
  leaves: LineExit
  marker?: LineMarkerKind
  markerTop: number
  curve?: LineCurve
  isDrawnIn: boolean
  isDrawnToNext: boolean
}

/** Every marker is centred in a box of this size. */
const MARKER_BOX_SIZE = 64

/** Everything drawn left of the words of a row. The words say the same, so it is only decoration. */
export const LineGutter: React.FC<LineGutterProps> = ({
  position,
  enters,
  leaves,
  marker,
  markerTop,
  curve,
  isDrawnIn,
  isDrawnToNext,
}) => {
  const isReducedMotion = useReducedMotion()
  const timings = getLineDrawTimings({
    isDrawnIn: isDrawnIn && !isReducedMotion,
    isDrawnToNext: isDrawnToNext && !isReducedMotion,
    enters,
  })
  const hasMarker = marker !== undefined

  const renderMarker = (shownMarker: LineMarkerKind) => {
    if (timings.marker) {
      return (
        <LandingMarker timing={timings.marker}>
          <LineMarker marker={shownMarker} />
        </LandingMarker>
      )
    }

    return <LineMarker marker={shownMarker} />
  }

  return (
    <View aria-hidden style={styles.gutter}>
      {curve && (
        <LineCurveSegment curve={curve} position={position} isMeetingLine={leaves !== 'none'} />
      )}
      {hasMarker && enters !== 'none' && (
        <LineSegment
          from={position}
          to={enters === 'open' ? 'open' : position}
          top={0}
          height={markerTop}
          timing={timings.entrance}
        />
      )}
      {leaves !== 'none' && (
        <LineSegment
          from={position}
          to={leaves}
          top={hasMarker ? markerTop : 0}
          timing={timings.exit}
        />
      )}
      {hasMarker && (
        <View
          style={[
            styles.markerBox,
            {
              top: markerTop - MARKER_BOX_SIZE / 2,
              left: LINE_POSITION_X[position] - MARKER_BOX_SIZE / 2,
              // The line never takes touches, but an avatar on it may open a profile.
              pointerEvents: typeof marker === 'string' ? 'none' : 'box-none',
            },
          ]}
        >
          {renderMarker(marker)}
        </View>
      )}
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
    pointerEvents: 'box-none',
  },
  markerBox: {
    position: 'absolute',
    width: MARKER_BOX_SIZE,
    height: MARKER_BOX_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
