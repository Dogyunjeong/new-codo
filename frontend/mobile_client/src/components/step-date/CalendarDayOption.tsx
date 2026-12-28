import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View, ViewProps } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import type { CalendarDay } from './calendarDay'
import { formatFullDay } from './calendarLabels'
import { stepDateTestIds } from './stepDateTestIds'

interface CalendarDayOptionProps extends Pick<ViewProps, 'tabIndex'> {
  day: CalendarDay
  isSelected: boolean
  isToday: boolean
  onSelect: (dayOfMonth: number) => void
}

export const CALENDAR_DAY_HEIGHT = 44

/** One day of the calendar, as a radio button. */
export const CalendarDayOption: React.FC<CalendarDayOptionProps> = ({
  day,
  isSelected,
  isToday,
  onSelect,
  tabIndex,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const fullDay = formatFullDay(day, i18n.language)

  return (
    <Pressable
      testID={stepDateTestIds.day(day.dayOfMonth)}
      tabIndex={tabIndex}
      onPress={() => onSelect(day.dayOfMonth)}
      accessibilityRole="radio"
      accessibilityLabel={isToday ? t('stepDate.dayTodayLabel', { day: fullDay }) : fullDay}
      aria-checked={isSelected}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.circle,
          isToday && styles.todayCircle,
          isSelected && styles.selectedCircle,
        ]}
      >
        {/* The circle keeps its size, so very large text must still fit in it. */}
        <Text
          maxFontSizeMultiplier={1.5}
          style={[styles.dayOfMonth, isSelected && styles.selectedDayOfMonth]}
        >
          {day.dayOfMonth}
        </Text>
      </View>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    option: {
      flex: 1,
      height: CALENDAR_DAY_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      opacity: 0.7,
    },
    circle: {
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: 'transparent',
      borderRadius: theme.borderRadius.full,
    },
    todayCircle: {
      borderColor: theme.colors.primary,
    },
    selectedCircle: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    dayOfMonth: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    selectedDayOfMonth: {
      ...theme.typography.button,
      color: theme.colors.onPrimary,
    },
  })
