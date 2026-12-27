import type { JourneyActivity } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import { Pill } from '../common/Pill'

interface JourneyActivityBadgeProps {
  activity: JourneyActivity
  stepsCount: number
}

/** Shows nothing for a journey without steps: it is neither active nor ongoing yet. */
export const JourneyActivityBadge: React.FC<JourneyActivityBadgeProps> = ({
  activity,
  stepsCount,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()

  if (stepsCount === 0) {
    return null
  }

  return (
    <Pill
      label={t(`common.cards.journeyActivity.${activity}`)}
      backgroundColor={activity === 'active' ? theme.colors.surfaceMuted : theme.colors.border}
      style={styles.badge}
    />
  )
}

const styles = StyleSheet.create({
  badge: {
    flexShrink: 0,
    minHeight: 20,
    // Together with the pill's 1px border this makes 8.
    paddingHorizontal: 7,
  },
})
