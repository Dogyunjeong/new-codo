import type { StepOnLine } from '@base/shared-types'

/** What stands below the step as the way its journey goes on. */
export type StepAfterThis = 'nextStep' | 'whereAuthorIsNow' | 'whatHappenedNext' | 'none'

export const getStepAfterThis = (
  { nextStep, journey }: Pick<StepOnLine, 'nextStep' | 'journey'>,
  isOwnStep: boolean,
): StepAfterThis => {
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
