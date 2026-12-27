import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { MyJourney } from '../../hooks/journey/loadMyJourneys'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { formatLongDate } from '../cards/cardDates'
import { CardPressable } from '../cards/CardPressable'
import { JourneyActivityBadge } from './JourneyActivityBadge'
import { JourneyCoverImage } from './JourneyCoverImage'
import { journeyTestIds } from './journeyTestIds'
import { createMyJourneyCardStyles, MY_JOURNEY_COVER_HEIGHT } from './myJourneyCardStyles'

interface MyJourneyCardProps {
  journey: MyJourney
  onPress: (journeyId: string) => void
}

export const MyJourneyCard: React.FC<MyJourneyCardProps> = ({ journey, onPress }) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const cardStyles = useThemedStyles(createMyJourneyCardStyles)
  const styles = useThemedStyles(createStyles)

  const hasSteps = journey.stepsCount > 0
  const privacy = journey.isPrivate && t('common.cards.privateJourney')
  const activity = hasSteps && t(`common.cards.journeyActivity.${journey.activity}`)
  const lastStep =
    hasSteps &&
    journey.lastStepAt &&
    t('journey.myJourneys.lastStep', { date: formatLongDate(journey.lastStepAt, i18n.language) })
  const stepsCount = hasSteps
    ? t('common.stepsCount', { count: journey.stepsCount })
    : t('journey.myJourneys.noSteps')

  return (
    <CardPressable
      style={cardStyles.card}
      onPress={() => onPress(journey.id)}
      accessibilityLabel={[
        journey.title,
        privacy,
        activity,
        journey.description,
        lastStep,
        stepsCount,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
      testID={journeyTestIds.myJourneys.journeyCard(journey.id)}
    >
      <JourneyCoverImage journey={journey} height={MY_JOURNEY_COVER_HEIGHT} />

      <View style={cardStyles.body}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={2}>
            {journey.title}
          </Text>
          {privacy && (
            <View accessibilityRole="image" accessibilityLabel={privacy}>
              <FontAwesome6 name="lock" size={12} color={theme.colors.secondaryText} solid />
            </View>
          )}
          <JourneyActivityBadge activity={journey.activity} stepsCount={journey.stepsCount} />
        </View>

        {journey.description !== '' && (
          <Text style={styles.detail} numberOfLines={2}>
            {journey.description}
          </Text>
        )}

        <View style={styles.lastStepAndCount}>
          {lastStep && <Text style={styles.detail}>{lastStep}</Text>}
          <Text style={styles.detail}>{stepsCount}</Text>
        </View>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    title: {
      flex: 1,
      fontFamily: fontFamilies.regular,
      fontSize: 16,
      lineHeight: 24,
      color: theme.colors.primaryText,
    },
    detail: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    lastStepAndCount: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      columnGap: theme.spacing.sm,
    },
  })
