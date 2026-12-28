import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from '../common/IconButton'
import { formatCalendarMonth } from './calendarLabels'
import { addMonths, CalendarMonth } from './calendarMonth'
import { stepDateTestIds } from './stepDateTestIds'

interface CalendarMonthHeaderProps {
  month: CalendarMonth
  hasNextMonth: boolean
  /** False until the month changes, so opening the sheet doesn't read it aloud */
  isAnnounced: boolean
  onTurnToMonth: (month: CalendarMonth) => void
}

export const CalendarMonthHeader: React.FC<CalendarMonthHeaderProps> = ({
  month,
  hasNextMonth,
  isAnnounced,
  onTurnToMonth,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const title = formatCalendarMonth(month, i18n.language)

  useIosAnnouncement(isAnnounced ? title : null)

  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" aria-level={3} aria-live="polite" style={styles.title}>
        {title}
      </Text>
      <IconButton
        testID={stepDateTestIds.previousMonthButton}
        iconName="chevron-left"
        accessibilityLabel={t('stepDate.previousMonth')}
        onPress={() => onTurnToMonth(addMonths(month, -1))}
      />
      <IconButton
        testID={stepDateTestIds.nextMonthButton}
        iconName="chevron-right"
        accessibilityLabel={t('stepDate.nextMonth')}
        onPress={() => onTurnToMonth(addMonths(month, 1))}
        disabled={!hasNextMonth}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingLeft: theme.spacing.sm,
    },
    title: {
      ...theme.typography.button,
      flex: 1,
      color: theme.colors.primaryText,
    },
  })
