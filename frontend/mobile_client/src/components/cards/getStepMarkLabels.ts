import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'

const getMomentLabels = (moment: StepDetails['moment'], t: TFunction): string[] => {
  switch (moment) {
    case 'up':
      return [t('common.stepLine.meta.upMoment')]
    case 'down':
      return [t('common.stepLine.meta.downMoment')]
    default:
      return []
  }
}

/** What the author marked on the step: "Milestone", "Up Moment", both, or nothing. */
export const getStepMarkLabels = (
  { isMilestone, moment }: Pick<StepDetails, 'isMilestone' | 'moment'>,
  t: TFunction,
): string[] => {
  const momentLabels = getMomentLabels(moment, t)

  if (isMilestone) {
    return [t('common.stepLine.meta.milestone'), ...momentLabels]
  }

  return momentLabels
}
