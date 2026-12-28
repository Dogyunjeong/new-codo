import type { TFunction } from 'i18next'

const MINUTE_IN_MS = 60 * 1000
const HOUR_IN_MS = 60 * MINUTE_IN_MS
const DAY_IN_MS = 24 * HOUR_IN_MS
const WEEK_IN_MS = 7 * DAY_IN_MS

/** "June 4, 2025" */
export const formatLongDate = (date: Date, language: string): string =>
  date.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' })

/** "Jan 15, 2025" */
export const formatShortDate = (date: Date, language: string): string =>
  date.toLocaleDateString(language, { year: 'numeric', month: 'short', day: 'numeric' })

/** "2h ago", or null once a week has passed. */
export const formatRecentTime = (date: Date, t: TFunction): string | null => {
  const elapsedMs = Date.now() - date.getTime()

  // Also covers a date slightly in the future, when the phone's clock runs behind.
  if (elapsedMs < MINUTE_IN_MS) {
    return t('common.time.justNow')
  }

  if (elapsedMs < HOUR_IN_MS) {
    return t('common.time.minutesAgo', { count: Math.floor(elapsedMs / MINUTE_IN_MS) })
  }

  if (elapsedMs < DAY_IN_MS) {
    return t('common.time.hoursAgo', { count: Math.floor(elapsedMs / HOUR_IN_MS) })
  }

  if (elapsedMs < WEEK_IN_MS) {
    return t('common.time.daysAgo', { count: Math.floor(elapsedMs / DAY_IN_MS) })
  }

  return null
}

/** "2h ago", or the short date once a week has passed. */
export const formatRelativeTime = (date: Date, t: TFunction, language: string): string =>
  formatRecentTime(date, t) ?? formatShortDate(date, language)
