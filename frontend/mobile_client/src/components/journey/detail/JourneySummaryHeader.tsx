import type { JourneySummary, StepDetails } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { JourneyActivityBadge } from '../JourneyActivityBadge'
import { journeyTestIds } from '../journeyTestIds'
import { getJourneyFacts } from './getJourneyFacts'
import { JourneyHeaderTrace } from './JourneyHeaderTrace'

interface JourneySummaryHeaderProps {
  journey: JourneySummary
  /** The oldest step first. */
  steps: StepDetails[]
  /** For your own journey */
  onAddStepPress?: () => void
}

/** Everything above the steps; it scrolls away with them. */
export const JourneySummaryHeader: React.FC<JourneySummaryHeaderProps> = ({
  journey,
  steps,
  onAddStepPress,
}) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const facts = getJourneyFacts({ journey, steps, now: new Date(), language: i18n.language, t })

  return (
    <View style={styles.summary}>
      <View style={styles.nameAndBadge}>
        <Text testID={journeyTestIds.detail.title} accessibilityRole="header" style={styles.name}>
          {journey.title}
        </Text>
        <JourneyActivityBadge activity={journey.activity} stepsCount={steps.length} />
      </View>
      <Text testID={journeyTestIds.detail.facts} style={styles.facts}>
        {facts}
      </Text>
      {journey.isPrivate && (
        <View testID={journeyTestIds.detail.onlyYouCanSee} style={styles.onlyYouCanSee}>
          <FontAwesome6
            aria-hidden
            name="lock"
            size={10}
            color={theme.colors.secondaryText}
            solid
          />
          <Text style={styles.onlyYouCanSeeText}>{t('journey.detail.onlyYouCanSee')}</Text>
        </View>
      )}
      {journey.description !== '' && <Text style={styles.description}>{journey.description}</Text>}
      <View style={styles.trace}>
        <JourneyHeaderTrace steps={steps} onAddStepPress={onAddStepPress} />
      </View>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    summary: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: 20,
    },
    nameAndBadge: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.sm,
      rowGap: theme.spacing.xs,
    },
    name: {
      ...theme.typography.journeyName,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
    facts: {
      ...theme.typography.caption,
      marginTop: theme.spacing.xs,
      color: theme.colors.secondaryText,
    },
    onlyYouCanSee: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: theme.spacing.xs,
    },
    onlyYouCanSeeText: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    description: {
      ...theme.typography.body,
      marginTop: theme.spacing.sm,
      color: theme.colors.primaryText,
    },
    trace: {
      marginTop: theme.spacing.lg,
    },
  })
