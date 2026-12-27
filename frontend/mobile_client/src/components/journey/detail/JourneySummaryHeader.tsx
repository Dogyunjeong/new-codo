import type { JourneySummary } from '@base/shared-types'
import React, { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { formatLongDate } from '../../cards/cardDates'
import { Pill } from '../../common/Pill'
import { JourneyActivityBadge } from '../JourneyActivityBadge'
import { JourneyCoverImage } from '../JourneyCoverImage'
import { journeyTestIds } from '../journeyTestIds'
import { JOURNEY_COVER_HEIGHT } from './journeyDetailSizes'

interface JourneySummaryHeaderProps {
  journey: JourneySummary
  stepsCount: number
  ownerRow: ReactNode
}

/** Everything above the steps; it scrolls away with them. */
export const JourneySummaryHeader: React.FC<JourneySummaryHeaderProps> = ({
  journey,
  stepsCount,
  ownerRow,
}) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const facts = [
    t(`common.categories.${journey.category}`),
    t('journey.detail.startedOn', { date: formatLongDate(journey.createdAt, i18n.language) }),
    t('common.stepsCount', { count: stepsCount }),
  ]

  return (
    <View>
      <JourneyCoverImage journey={journey} height={JOURNEY_COVER_HEIGHT} />
      <View style={styles.summary}>
        <View style={styles.titleAndBadges}>
          <Text
            testID={journeyTestIds.detail.title}
            accessibilityRole="header"
            style={styles.title}
          >
            {journey.title}
          </Text>
          <View style={styles.badges}>
            <JourneyActivityBadge activity={journey.activity} stepsCount={stepsCount} />
            {journey.isPrivate && (
              <Pill
                label={t('common.cards.privateJourney')}
                iconName="lock"
                style={styles.privateBadge}
              />
            )}
          </View>
        </View>
        <Text style={styles.facts}>{facts.join(' • ')}</Text>
        {journey.description !== '' && <Text style={styles.description}>{journey.description}</Text>}
      </View>
      {ownerRow}
      <View style={styles.band} />
      {stepsCount > 0 && (
        <Text accessibilityRole="header" style={styles.stepsTitle}>
          {t('journey.detail.stepsTitle')}
        </Text>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    summary: {
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
    },
    titleAndBadges: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
    },
    title: {
      flex: 1,
      fontFamily: fontFamilies.regular,
      fontSize: 18,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
    badges: {
      flexShrink: 0,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      // Centres the badges on the first line of the title.
      marginTop: 2,
    },
    privateBadge: {
      minHeight: 20,
      // Together with the pill's 1px border this makes 8.
      paddingHorizontal: 7,
      backgroundColor: theme.colors.border,
    },
    facts: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    description: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    band: {
      height: theme.spacing.md,
      marginTop: theme.spacing.sm,
      backgroundColor: theme.colors.surfaceMuted,
    },
    stepsTitle: {
      padding: theme.spacing.lg,
      fontFamily: fontFamilies.regular,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
  })
