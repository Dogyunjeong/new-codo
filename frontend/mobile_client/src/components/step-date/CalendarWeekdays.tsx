import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getWeekdayInitials } from './calendarLabels'

interface CalendarWeekdaysProps {
  firstWeekday: number
}

/** Screen readers skip the initials: each day's label names its weekday. */
export const CalendarWeekdays: React.FC<CalendarWeekdaysProps> = ({ firstWeekday }) => {
  const { i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View aria-hidden style={styles.weekdays}>
      {getWeekdayInitials(firstWeekday, i18n.language).map((initial, columnIndex) => (
        <Text key={columnIndex} style={styles.weekday}>
          {initial}
        </Text>
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    weekdays: {
      flexDirection: 'row',
      paddingBottom: theme.spacing.sm,
    },
    weekday: {
      ...theme.typography.caption,
      flex: 1,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
