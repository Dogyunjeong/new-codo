import { formatLongDate } from '../cards/cardDates'
import { isSameCalendarDay, toCalendarDay } from '../step-date/calendarDay'

interface HappenedAtLabelOptions {
  /** null = today */
  happenedAt: Date | null
  todayLabel: string
  language: string
}

/** "Today" or "June 4, 2025" */
export const getHappenedAtLabel = ({
  happenedAt,
  todayLabel,
  language,
}: HappenedAtLabelOptions): string => {
  if (!happenedAt || isSameCalendarDay(toCalendarDay(happenedAt), toCalendarDay(new Date()))) {
    return todayLabel
  }

  return formatLongDate(happenedAt, language)
}
