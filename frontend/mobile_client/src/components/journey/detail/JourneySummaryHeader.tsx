import type { JourneySummary, StepDetails } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useTextBesideOthersStyle } from '../../../hooks/useTextBesideOthersStyle'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { PostCard } from '../../cards/PostCard'
import { JourneyActivityBadge } from '../JourneyActivityBadge'
import { journeyTestIds } from '../journeyTestIds'
import { getJourneyFacts } from './getJourneyFacts'

interface JourneySummaryHeaderProps {
  journey: JourneySummary
  /** The oldest step first. */
  steps: StepDetails[]
}

/** With less room than this beside the badge, the badge takes its own line. */
const NAME_MIN_WIDTH = 180

/** What the journey is about, on the first card; it scrolls away with the steps. */
export const JourneySummaryHeader: React.FC<JourneySummaryHeaderProps> = ({ journey, steps }) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const nameBesideBadge = useTextBesideOthersStyle(NAME_MIN_WIDTH)
  const facts = getJourneyFacts({ journey, steps, now: new Date(), language: i18n.language, t })

  return (
    <PostCard>
      <View>
        <View style={styles.nameAndBadge}>
          <Text
            testID={journeyTestIds.detail.title}
            accessibilityRole="header"
            style={[styles.name, nameBesideBadge]}
          >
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
      </View>
    </PostCard>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    nameAndBadge: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    name: {
      ...theme.typography.journeyName,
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
  })
