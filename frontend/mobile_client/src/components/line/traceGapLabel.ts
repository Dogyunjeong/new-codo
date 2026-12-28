interface TracePoint {
  x: number
  y: number
}

export interface TraceGapLabelPlace {
  left: number
  width: number
  /** From the bottom of the trace to the bottom of the text. */
  bottom: number
}

/** On the wide side for the 12px caption, so that a label never touches a dot. */
const CHARACTER_WIDTH = 7
const ROOM_BESIDE_LABEL = 20
const DOT_TO_LABEL_BOX = 8
const LINE_TO_LABEL = 5

/** The dots of the other gaps would touch below this. */
const MIN_AVERAGE_OTHER_GAP = 8

/**
 * How wide a gap must be to carry the label, or null when the label does not
 * fit without pushing the other steps into each other.
 */
export const getLabelledGapWidth = (
  label: string,
  fontScale: number,
  gapsCount: number,
  traceWidth: number,
): number | null => {
  if (label.length === 0) {
    return null
  }

  const gapWidth = label.length * CHARACTER_WIDTH * fontScale + ROOM_BESIDE_LABEL * 2
  const otherGapsWidth = (gapsCount - 1) * MIN_AVERAGE_OTHER_GAP

  if (gapWidth + otherGapsWidth > traceWidth) {
    return null
  }

  return gapWidth
}

/** In the middle of the gap, just above the higher of its two dots. */
export const getGapLabelPlace = (
  from: TracePoint,
  to: TracePoint,
  traceHeight: number,
): TraceGapLabelPlace => ({
  left: from.x + DOT_TO_LABEL_BOX,
  width: to.x - from.x - DOT_TO_LABEL_BOX * 2,
  bottom: traceHeight - Math.min(from.y, to.y) + LINE_TO_LABEL,
})
