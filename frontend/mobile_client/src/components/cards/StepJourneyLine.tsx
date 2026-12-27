import type { StepDetails } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from './CardPressable'

interface StepJourneyLineProps {
  journey: NonNullable<StepDetails['journey']>
  onPress?: () => void
}

/** "From Corporate to Creative • 24 steps" */
export const StepJourneyLine: React.FC<StepJourneyLineProps> = ({ journey, onPress }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const titleAndSteps = [journey.title, t('common.stepsCount', { count: journey.stepsCount })]

  return (
    <CardPressable
      style={styles.line}
      onPress={onPress}
      accessibilityLabel={titleAndSteps.join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
    >
      <Text style={styles.text}>{titleAndSteps.join(' • ')}</Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Reaches into the card's own spacing, so one line of text is a 44px press area.
    line: {
      marginVertical: -theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
