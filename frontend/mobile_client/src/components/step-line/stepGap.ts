const DAY_IN_MS = 24 * 60 * 60 * 1000

const getCalendarDay = (date: Date): number =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())

/** Midnights between two moments, so yesterday evening is one day before this morning. */
export const getCalendarDaysBetween = (earlierDate: Date, laterDate: Date): number =>
  Math.round((getCalendarDay(laterDate) - getCalendarDay(earlierDate)) / DAY_IN_MS)
