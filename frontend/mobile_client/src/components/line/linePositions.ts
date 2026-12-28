import type { StepMoment } from '@base/shared-types'

export type LinePosition = 'left' | 'middle' | 'right'

/** The gutter left of the words, where the line runs. */
export const LINE_GUTTER_WIDTH = 64

/** How far the line is from the left edge of the gutter. */
export const LINE_POSITION_X: Record<LinePosition, number> = {
  left: 20,
  middle: 32,
  right: 44,
}

/** A Down Moment bends the line to the left, an Up Moment to the right. */
export const getLinePosition = (moment: StepMoment): LinePosition => {
  switch (moment) {
    case 'down':
      return 'left'
    case 'up':
      return 'right'
    default:
      return 'middle'
  }
}
