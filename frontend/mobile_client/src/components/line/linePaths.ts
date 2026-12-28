import type { LinePosition } from './linePositions'
import { LINE_POSITION_X } from './linePositions'
import type { LineCurve } from './lineRowTypes'

/** Bends are drawn this high and then stretched to the height of their row. */
export const BEND_PATH_HEIGHT = 100

/** From the line to where another person's curve runs level. */
const CURVE_WIDTH = 16

/**
 * The line from the top of its box to the bottom. Both ends are vertical, so
 * the next piece of the line continues it without a corner.
 */
export const getBendPath = (from: LinePosition, to: LinePosition): string => {
  const fromX = LINE_POSITION_X[from]
  const toX = LINE_POSITION_X[to]

  return `M${fromX} 0 C${fromX} 50 ${toX} 50 ${toX} 100`
}

interface QuietCurve {
  path: string
  /** The y in the path where the curve runs level, next to the words. */
  levelY: number
}

const getJoiningCurve = (position: LinePosition, isMeetingLine: boolean): QuietCurve => {
  const x = LINE_POSITION_X[position]
  // Without a line to flow into, the curve runs on to the end of its box.
  const endY = isMeetingLine ? 40 : 44

  return { path: `M64 22 H${x + CURVE_WIDTH} Q${x} 22 ${x} ${endY}`, levelY: 22 }
}

const getBranchingCurve = (position: LinePosition): QuietCurve => {
  const x = LINE_POSITION_X[position]

  return { path: `M${x} 4 Q${x} 26 ${x + CURVE_WIDTH} 26 H64`, levelY: 26 }
}

/** Another person's curve, between the line and the right edge of the gutter. */
export const getQuietCurve = (
  curve: LineCurve,
  position: LinePosition,
  isMeetingLine: boolean,
): QuietCurve => {
  switch (curve) {
    case 'joins':
      return getJoiningCurve(position, isMeetingLine)
    case 'branches':
      return getBranchingCurve(position)
  }
}
