import { ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP } from '@base/shared-types'
import type { TFunction } from 'i18next'

const DAY_IN_MS = 24 * 60 * 60 * 1000

const getCalendarDay = (date: Date): number =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** Midnights between two moments, so yesterday evening is one day before this morning. */
const getCalendarDaysBetween = (earlierDate: Date, laterDate: Date): number =>
  Math.round((getCalendarDay(laterDate) - getCalendarDay(earlierDate)) / DAY_IN_MS)

/** "What happened next?", or "What happened since?" once the journey is no longer Active. */
export const getNextStepQuestion = (lastStepDate: Date, t: TFunction): string => {
  const daysSinceLastStep = getCalendarDaysBetween(lastStepDate, new Date())

  if (daysSinceLastStep >= ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP) {
    return t('common.step.nextStepPrompt.since')
  }

  return t('common.step.nextStepPrompt.next')
}
