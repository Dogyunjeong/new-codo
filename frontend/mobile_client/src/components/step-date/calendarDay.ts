/** A day as the calendar on the wall shows it, in the phone's time zone and without a time. */
export interface CalendarDay {
  year: number
  /** 0 is January, as in `Date` */
  monthIndex: number
  dayOfMonth: number
}

export const toCalendarDay = (date: Date): CalendarDay => ({
  year: date.getFullYear(),
  monthIndex: date.getMonth(),
  dayOfMonth: date.getDate(),
})

export const isSameCalendarDay = (day: CalendarDay, otherDay: CalendarDay): boolean =>
  day.year === otherDay.year &&
  day.monthIndex === otherDay.monthIndex &&
  day.dayOfMonth === otherDay.dayOfMonth

/** Noon exists on every day. Midnight doesn't where the clocks change at midnight. */
export const toLocalNoon = ({ year, monthIndex, dayOfMonth }: CalendarDay): Date =>
  new Date(year, monthIndex, dayOfMonth, 12)
