import type { TFunction } from 'i18next'

const DAY_IN_MS = 24 * 60 * 60 * 1000
const DAYS_IN_WEEK = 7
const AVERAGE_DAYS_IN_MONTH = 30.44
const MONTHS_IN_YEAR = 12

/** From here on, a gap is told in the larger unit. */
const FIRST_DAYS_TOLD_IN_WEEKS = 14
const FIRST_DAYS_TOLD_IN_MONTHS = 60
const FIRST_MONTHS_TOLD_IN_YEARS = 24

const getCalendarDay = (date: Date): number =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** Midnights between two moments, so yesterday evening is one day before this morning. */
export const getCalendarDaysBetween = (earlierDate: Date, laterDate: Date): number =>
  Math.round((getCalendarDay(laterDate) - getCalendarDay(earlierDate)) / DAY_IN_MS)

export interface StepDuration {
  unit: 'days' | 'weeks' | 'months' | 'years'
  count: number
}

/** A number of days in the unit every text on a line tells it in, so 21 days are 3 weeks everywhere. */
export const getStepDuration = (days: number): StepDuration => {
  if (days < FIRST_DAYS_TOLD_IN_WEEKS) {
    return { unit: 'days', count: days }
  }

  if (days < FIRST_DAYS_TOLD_IN_MONTHS) {
    return { unit: 'weeks', count: Math.round(days / DAYS_IN_WEEK) }
  }

  const months = Math.round(days / AVERAGE_DAYS_IN_MONTH)

  if (months < FIRST_MONTHS_TOLD_IN_YEARS) {
    return { unit: 'months', count: months }
  }

  return { unit: 'years', count: Math.round(months / MONTHS_IN_YEAR) }
}

/** The time between two steps in words, in the same tone for any length: "9 days later". */
export const getStepGapText = (
  earlierDate: Date | null | undefined,
  laterDate: Date | null | undefined,
  t: TFunction,
): string | null => {
  if (!earlierDate || !laterDate) {
    return null
  }

  const days = getCalendarDaysBetween(earlierDate, laterDate)

  if (Number.isNaN(days)) {
    return null
  }

  // Dates can be changed later, so the pair may even be the wrong way around for a moment.
  if (days <= 0) {
    return t('common.stepLine.gap.sameDay')
  }

  if (days === 1) {
    return t('common.stepLine.gap.nextDay')
  }

  const { unit, count } = getStepDuration(days)

  return t(`common.stepLine.gap.${unit}`, { count })
}
