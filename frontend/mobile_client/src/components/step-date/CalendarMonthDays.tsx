import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { getRadioGroupKeyboard } from '../../hooks/radioGroupKeyboard'
import { CalendarDay, isSameCalendarDay } from './calendarDay'
import { CALENDAR_DAY_HEIGHT, CalendarDayOption } from './CalendarDayOption'
import {
  arrangeDaysInWeeks,
  CalendarMonth,
  DAYS_PER_WEEK,
  getBegunDaysOfMonth,
} from './calendarMonth'

interface CalendarMonthDaysProps {
  month: CalendarMonth
  firstWeekday: number
  selectedDay: CalendarDay
  today: CalendarDay
  onSelectDay: (dayOfMonth: number) => void
}

const MOST_WEEKS_IN_A_MONTH = 6

/** A choice of exactly one day. Days after today are left out. */
export const CalendarMonthDays: React.FC<CalendarMonthDaysProps> = ({
  month,
  firstWeekday,
  selectedDay,
  today,
  onSelectDay,
}) => {
  const { t } = useTranslation()
  const daysOfMonth = getBegunDaysOfMonth(month, today)

  const { groupProps, getOptionProps } = getRadioGroupKeyboard({
    values: daysOfMonth,
    selectedValue: daysOfMonth.find((dayOfMonth) =>
      isSameCalendarDay({ ...month, dayOfMonth }, selectedDay)
    ),
    onSelect: onSelectDay,
    isLocked: false,
    valuesPerRow: DAYS_PER_WEEK,
  })

  return (
    <View
      {...groupProps}
      accessibilityRole="radiogroup"
      accessibilityLabel={t('stepDate.question')}
      style={styles.weeks}
    >
      {arrangeDaysInWeeks(month, daysOfMonth, firstWeekday).map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((dayOfMonth, columnIndex) => {
            if (dayOfMonth === null) {
              return <View key={columnIndex} style={styles.emptyPlace} />
            }

            const day = { ...month, dayOfMonth }

            return (
              <CalendarDayOption
                key={columnIndex}
                {...getOptionProps(dayOfMonth)}
                day={day}
                isSelected={isSameCalendarDay(day, selectedDay)}
                isToday={isSameCalendarDay(day, today)}
                onSelect={onSelectDay}
              />
            )
          })}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  // As tall as the longest month, so the month buttons stay where they are.
  weeks: {
    minHeight: MOST_WEEKS_IN_A_MONTH * CALENDAR_DAY_HEIGHT,
  },
  week: {
    flexDirection: 'row',
  },
  emptyPlace: {
    flex: 1,
  },
})
