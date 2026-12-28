import type { StepMoment } from '@base/shared-types'
import type { TFunction } from 'i18next'

export interface StepMetaDetails {
  moment: StepMoment
  isMilestone: boolean
  isFirstStep?: boolean
}

const getMomentText = (moment: StepMoment, t: TFunction): string | null => {
  switch (moment) {
    case 'up':
      return t('common.stepLine.meta.upMoment')
    case 'down':
      return t('common.stepLine.meta.downMoment')
    default:
      return null
  }
}

/** What stands beside a step's time: "First step", "Up Moment", "Milestone". */
export const getStepMetaParts = (
  { moment, isMilestone, isFirstStep = false }: StepMetaDetails,
  t: TFunction,
): string[] =>
  [
    isFirstStep ? t('common.stepLine.meta.firstStep') : null,
    getMomentText(moment, t),
    isMilestone ? t('common.stepLine.meta.milestone') : null,
  ].filter((part) => part !== null)
