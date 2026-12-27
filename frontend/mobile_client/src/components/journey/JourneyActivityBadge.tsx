import type { JourneyActivity } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import { Pill } from '../common/Pill'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'

interface JourneyActivityBadgeProps {
  activity: JourneyActivity
  stepsCount: number
}

/** Shows nothing for a journey without steps. */
export const JourneyActivityBadge: React.FC<JourneyActivityBadgeProps> = ({
  activity,
  stepsCount,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const label = getJourneyActivityLabel({ activity, stepsCount }, t)

  if (!label) {
    return null
  }

  return (
    <Pill
      label={label}
      backgroundColor={activity === 'ongoing' ? theme.colors.border : undefined}
      style={styles.badge}
    />
  )
}

const styles = StyleSheet.create({
  // A little smaller than the tags this Pill is made for
  badge: {
    flexShrink: 0,
    minHeight: 20,
    // Together with the pill's 1px border this makes 8.
    paddingHorizontal: 7,
  },
})
