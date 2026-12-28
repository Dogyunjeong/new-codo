import { CalendarDay, toLocalNoon } from './calendarDay'
import { CalendarMonth, DAYS_PER_WEEK } from './calendarMonth'

/** January 1, 2023 was a Sunday, so day 1 + n has weekday n. */
const getDateWithWeekday = (weekday: number): Date => new Date(2023, 0, 1 + weekday, 12)

/** "S", "M", "T"… in the order of the calendar's columns */
export const getWeekdayInitials = (firstWeekday: number, language: string): string[] =>
  Array.from({ length: DAYS_PER_WEEK }, (_, columnIndex) =>
    getDateWithWeekday((firstWeekday + columnIndex) % DAYS_PER_WEEK).toLocaleDateString(language, {
      weekday: 'narrow',
    })
  )

/** "June 2025" */
export const formatCalendarMonth = (month: CalendarMonth, language: string): string =>
  toLocalNoon({ ...month, dayOfMonth: 1 }).toLocaleDateString(language, {
    year: 'numeric',
    month: 'long',
  })

/** "Monday, June 2, 2025" */
export const formatFullDay = (day: CalendarDay, language: string): string =>
  toLocalNoon(day).toLocaleDateString(language, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
