import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { toCalendarDay } from './calendarDay'
import { CalendarMonth, isMonthBefore } from './calendarMonth'
import { CalendarMonthDays } from './CalendarMonthDays'
import { CalendarMonthHeader } from './CalendarMonthHeader'
import { CalendarWeekdays } from './CalendarWeekdays'
import { getFirstWeekday } from './firstWeekday'
import { getChosenStepDate } from './getChosenStepDate'

interface StepDateCalendarProps {
  date: Date
  onChangeDate: (date: Date) => void
}

/** One month at a time, up to today. Opens on the month of the date. */
export const StepDateCalendar: React.FC<StepDateCalendarProps> = ({ date, onChangeDate }) => {
  const { i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const [turnedToMonth, setTurnedToMonth] = useState<CalendarMonth | null>(null)
  const today = toCalendarDay(new Date())
  const selectedDay = toCalendarDay(date)
  // A date from a phone whose clock runs ahead can be in a month that hasn't begun.
  const openingMonth = isMonthBefore(today, selectedDay) ? today : selectedDay
  const visibleMonth = turnedToMonth ?? openingMonth
  const firstWeekday = getFirstWeekday(i18n.language)

  const handleSelectDay = (dayOfMonth: number) =>
    onChangeDate(
      getChosenStepDate({
        chosenDay: { ...visibleMonth, dayOfMonth },
        currentDate: date,
        now: new Date(),
      })
    )

  return (
    <View style={styles.calendar}>
      <CalendarMonthHeader
        month={visibleMonth}
        hasNextMonth={isMonthBefore(visibleMonth, today)}
        isAnnounced={turnedToMonth !== null}
        onTurnToMonth={setTurnedToMonth}
      />
      <CalendarWeekdays firstWeekday={firstWeekday} />
      <CalendarMonthDays
        month={visibleMonth}
        firstWeekday={firstWeekday}
        selectedDay={selectedDay}
        today={today}
        onSelectDay={handleSelectDay}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    calendar: {
      paddingHorizontal: theme.spacing.sm,
    },
  })
