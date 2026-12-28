import { getDaysBetween } from './traceSpacing'

/** The dates before and after the break are at `index` and `index + 1`. */
interface TraceGap {
  index: number
  days: number
}

const MIN_BREAK_DAYS = 30
const MIN_TIMES_LONGER = 2

/**
 * The one gap worth a label: at least a month, and at least twice as long as
 * any other gap. Null when no gap stands out. Takes the oldest date first.
 */
export const findLongBreak = (dates: Date[]): TraceGap | null => {
  const gaps = dates
    .slice(1)
    .map((date, index): TraceGap => ({ index, days: getDaysBetween(dates[index], date) }))
  const [longestGap, nextGap] = [...gaps].sort((first, second) => second.days - first.days)

  if (!longestGap || longestGap.days < MIN_BREAK_DAYS) {
    return null
  }

  if (nextGap && longestGap.days < nextGap.days * MIN_TIMES_LONGER) {
    return null
  }

  return longestGap
}
