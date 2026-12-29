import type { TFunction } from 'i18next'
import { formatLongDate, formatRecentTime } from '../cards/cardDates'

const MINUTE_IN_MS = 60 * 1000
const HOUR_IN_MS = 60 * MINUTE_IN_MS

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

/** "May 14", or "May 14, 2024" in another year than this one */
export const formatDayThisYear = (date: Date, language: string): string => {
  if (date.getFullYear() !== new Date().getFullYear()) {
    return formatLongDate(date, language)
  }

  return date.toLocaleDateString(language, { month: 'long', day: 'numeric' })
}
