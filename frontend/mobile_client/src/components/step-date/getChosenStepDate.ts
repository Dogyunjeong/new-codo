import { CalendarDay, isSameCalendarDay, toCalendarDay, toLocalNoon } from './calendarDay'

interface ChosenStepDateOptions {
  chosenDay: CalendarDay
  currentDate: Date
  now: Date
}

/** The date to save for a chosen day. The time is unknown, so an earlier day gets noon. */
export const getChosenStepDate = ({
  chosenDay,
  currentDate,
  now,
}: ChosenStepDateOptions): Date => {
  if (isSameCalendarDay(chosenDay, toCalendarDay(currentDate))) {
    return currentDate
  }

  // Noon could still be ahead today.
  if (isSameCalendarDay(chosenDay, toCalendarDay(now))) {
    return now
  }

  return toLocalNoon(chosenDay)
}
