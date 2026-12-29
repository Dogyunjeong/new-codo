import type { TFunction } from 'i18next'
import { formatLongDate, formatRecentTime } from '../cards/cardDates'

const MINUTE_IN_MS = 60 * 1000
const HOUR_IN_MS = 60 * MINUTE_IN_MS
const DAY_IN_MS = 24 * HOUR_IN_MS

interface StepDates {
  /** When it happened */
  date: Date
  /** When it was shared */
  sharedAt: Date
}

/**
 * The author picked an earlier day. Such a step is saved at midday of that day, at least
 * twelve hours before it was shared, so any hour told from it would be made up.
 */
const isBackDated = ({ date, sharedAt }: StepDates): boolean =>
  sharedAt.getTime() - date.getTime() > HOUR_IN_MS

/** "4h ago", or "April 19, 2025" once a week has passed or when the author picked the day. */
export const formatStepTime = (dates: StepDates, t: TFunction, language: string): string => {
  if (isBackDated(dates)) {
    return formatLongDate(dates.date, language)
  }

  return formatRecentTime(dates.date, t) ?? formatLongDate(dates.date, language)
}

/** "May 14", or "May 14, 2024" */
const formatDay = (date: Date, isYearShown: boolean, language: string): string => {
  if (isYearShown) {
    return formatLongDate(date, language)
  }

  return date.toLocaleDateString(language, { month: 'long', day: 'numeric' })
}

/** "May 14", or "May 14, 2024" in another year than this one */
export const formatDayThisYear = (date: Date, language: string): string =>
  formatDay(date, date.getFullYear() !== new Date().getFullYear(), language)

interface EntryTime {
  /** "May 14", "June 10, 2024" or "Just now" */
  day: string
  /** "2h ago", only within the first day */
  recentTime: string | null
}

/** When a step in a journey happened. The year is left out where the steps around it tell it. */
export const getEntryTime = (
  dates: StepDates,
  isYearShown: boolean,
  t: TFunction,
  language: string,
): EntryTime => {
  const { date } = dates
  const day = formatDay(date, isYearShown, language)
  const elapsedMs = Date.now() - date.getTime()

  if (isBackDated(dates) || elapsedMs >= DAY_IN_MS) {
    return { day, recentTime: null }
  }

  if (elapsedMs < MINUTE_IN_MS) {
    return { day: t('common.time.justNow'), recentTime: null }
  }

  return { day, recentTime: formatRecentTime(date, t) }
}
