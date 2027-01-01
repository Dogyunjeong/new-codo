import type { CalendarDay } from './calendarDay'

export type CalendarMonth = Pick<CalendarDay, 'year' | 'monthIndex'>

export const DAYS_PER_WEEK = 7

const toMonthNumber = ({ year, monthIndex }: CalendarMonth): number => year * 12 + monthIndex

export const isMonthBefore = (month: CalendarMonth, otherMonth: CalendarMonth): boolean =>
  toMonthNumber(month) < toMonthNumber(otherMonth)

export const addMonths = (month: CalendarMonth, monthsCount: number): CalendarMonth => {
  const monthNumber = toMonthNumber(month) + monthsCount

  return { year: Math.floor(monthNumber / 12), monthIndex: monthNumber % 12 }
}

// Day 0 of the next month is the last day of this one.
const getDaysCount = ({ year, monthIndex }: CalendarMonth): number =>
  new Date(year, monthIndex + 1, 0, 12).getDate()

/** The days of a month that have begun: all of them, or those up to today. */
export const getBegunDaysOfMonth = (month: CalendarMonth, today: CalendarDay): number[] => {
  if (isMonthBefore(today, month)) {
    return []
  }

  const daysCount = isMonthBefore(month, today) ? getDaysCount(month) : today.dayOfMonth

  return Array.from({ length: daysCount }, (_, index) => index + 1)
}

/** Rows of seven places. A place is null before the first day and after the last one. */
export const arrangeDaysInWeeks = (
  month: CalendarMonth,
  daysOfMonth: number[],
  firstWeekday: number
): (number | null)[][] => {
  const weekdayOfFirstDay = new Date(month.year, month.monthIndex, 1, 12).getDay()
  const emptyPlacesCount = (weekdayOfFirstDay - firstWeekday + DAYS_PER_WEEK) % DAYS_PER_WEEK
  const weeksCount = Math.ceil((emptyPlacesCount + daysOfMonth.length) / DAYS_PER_WEEK)

  return Array.from({ length: weeksCount }, (_week, weekIndex) =>
    Array.from({ length: DAYS_PER_WEEK }, (_place, placeIndex) => {
      const dayIndex = weekIndex * DAYS_PER_WEEK + placeIndex - emptyPlacesCount

      return daysOfMonth[dayIndex] ?? null
    })
  )
}
