import type { OwnJourney } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { formatLongDate } from '../cards/cardDates'
import { getCalendarDaysBetween } from '../step-line/stepGap'

const MAX_DAYS_TOLD_AS_AGO = 13

/** "Last step 2 days ago", under the name of a journey */
export const getLastStepCaption = (
  { lastStep }: Pick<OwnJourney, 'lastStep'>,
  t: TFunction,
  language: string,
): string => {
  if (!lastStep) {
    return t('journey.myJourneys.noSteps')
  }

  const { happenedAt } = lastStep
  const daysAgo = getCalendarDaysBetween(happenedAt, new Date())

  if (daysAgo <= 0) {
    return t('journey.myJourneys.lastStep.today')
  }

  if (daysAgo === 1) {
    return t('journey.myJourneys.lastStep.yesterday')
  }

  if (daysAgo <= MAX_DAYS_TOLD_AS_AGO) {
    return t('journey.myJourneys.lastStep.daysAgo', { count: daysAgo })
  }

  return t('journey.myJourneys.lastStep.onDate', { date: formatLongDate(happenedAt, language) })
}
