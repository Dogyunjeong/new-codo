import { DOT_SPACING } from './lineStrokes'

interface DottedLine {
  /** The middle of the first dot. */
  startY: number
  spacing: number
}

/**
 * The spacing gives a little, so that a dotted line starts and ends half a
 * space from a dot. Rows of any height then continue each other without a
 * wider or narrower gap.
 */
export const getDottedLine = (height: number): DottedLine => {
  const dotsCount = Math.max(1, Math.round(height / DOT_SPACING))
  const spacing = height / dotsCount

  return { startY: spacing / 2, spacing }
}

const DOT_LENGTH = 0.1

/** Round ends turn the very short dashes into dots. Android may skip dashes without any length. */
export const getDotDashes = (spacing: number): number[] => [
  DOT_LENGTH,
  Math.max(0, spacing - DOT_LENGTH),
]
