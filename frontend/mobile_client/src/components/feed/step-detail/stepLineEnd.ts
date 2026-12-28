import type { StepOnLine } from '@base/shared-types'
import { getLinePosition } from '../../line/linePositions'
import type { LineExit } from '../../line/lineRowTypes'

/** What stands below the step on its line. */
export type StepLineEnd = 'nextStep' | 'whereAuthorIsNow' | 'whatHappenedNext' | 'none'

export const getStepLineEnd = (
  { nextStep, journey }: Pick<StepOnLine, 'nextStep' | 'journey'>,
  isOwnStep: boolean
): StepLineEnd => {
  if (nextStep) {
    return 'nextStep'
  }

  if (!journey) {
    return 'none'
  }

  if (isOwnStep) {
    return 'whatHappenedNext'
  }

  return 'whereAuthorIsNow'
}

/** How the line leaves the last row of the step itself, towards what stands below it. */
export const getExitToLineEnd = (lineEnd: StepLineEnd, moment: StepOnLine['moment']): LineExit => {
  switch (lineEnd) {
    case 'nextStep':
      return getLinePosition(moment)
    case 'whereAuthorIsNow':
    case 'whatHappenedNext':
      return 'open'
    case 'none':
      return 'none'
  }
}
