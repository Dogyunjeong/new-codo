import type { JourneyLineStep } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { getCalendarDaysBetween, getStepDuration } from '../../../step-line/stepGap'

/** "7 more steps over 12 days" */
export const getFoldedStepsText = (foldedSteps: JourneyLineStep[], t: TFunction): string => {
  const count = foldedSteps.length
  const days = getCalendarDaysBetween(
    foldedSteps[0].happenedAt,
    foldedSteps[count - 1].happenedAt
  )

  if (!(days > 0)) {
    return t('journey.detail.foldedSteps.moreStepsOnOneDay', { count })
  }

  const duration = getStepDuration(days)

  return t('journey.detail.foldedSteps.moreSteps', {
    count,
    duration: t(`journey.detail.foldedSteps.duration.${duration.unit}`, { count: duration.count }),
  })
}
