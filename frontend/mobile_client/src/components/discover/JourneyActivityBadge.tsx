import type { JourneySummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { useTheme } from '../../hooks/useTheme'
import { Pill } from '../common/Pill'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'

interface JourneyActivityBadgeProps {
  journey: JourneySummary
}

export const JourneyActivityBadge: React.FC<JourneyActivityBadgeProps> = ({ journey }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const label = getJourneyActivityLabel(journey, t)

  if (!label) {
    return null
  }

  return (
    <Pill
      label={label}
      backgroundColor={journey.activity === 'ongoing' ? theme.colors.border : undefined}
      style={styles.badge}
    />
  )
}

const styles = StyleSheet.create({
  // A little smaller than the tags this Pill is made for
  badge: {
    minHeight: 20,
    paddingHorizontal: 7,
  },
})
