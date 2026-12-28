import type { StepMoment } from '@base/shared-types'
import type { LineEntrance, LineExit } from '../line'
import { getLinePosition } from '../line'

export interface StepOnLine {
  moment: StepMoment
  isMilestone: boolean
  /** The line above the step: `none` when nothing comes before it on this screen */
  enters?: LineEntrance
  /** Where the row below sits, or `open` when there is no next step yet. Straight on by default. */
  leaves?: LineExit
}

/** Where a step sits on the line, and the dot that marks it. */
export const getStepLineProps = ({ moment, isMilestone, enters = 'solid', leaves }: StepOnLine) => {
  const position = getLinePosition(moment)

  return {
    position,
    enters,
    leaves: leaves ?? position,
    marker: isMilestone ? ('turningPoint' as const) : ('dot' as const),
  }
}
