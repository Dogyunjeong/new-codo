import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { testIds } from '../../constants/testIds'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'
import { formatShortDate } from './cardDates'
import { CardPressable } from './CardPressable'
import { JourneyCardData } from './cardTypes'
import { JourneyCover } from './JourneyCover'

export interface JourneyCardProps {
  journey: JourneyCardData
  onPress?: (journey: JourneyCardData) => void
  /** The card is 200 wide unless this sets another width. */
  style?: StyleProp<ViewStyle>
}

export const JourneyCard: React.FC<JourneyCardProps> = ({ journey, onPress, style }) => {
  const { t, i18n } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const activity = t(`common.cards.journeyActivity.${journey.activity}`)
  const startDate = formatShortDate(journey.createdAt, i18n.language)
  const stepsCount = t('common.stepsCount', { count: journey.stepsCount })
  const privacy = journey.isPrivate ? t('common.cards.privateJourney') : ''

  return (
    <CardPressable
      style={[styles.card, style]}
      onPress={onPress && (() => onPress(journey))}
      accessibilityLabel={[journey.title, privacy, activity, journey.description, startDate, stepsCount]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
      testID={testIds.profile.journeyCard(journey.id)}
    >
      <JourneyCover journey={journey} />

      <View style={styles.body}>
        <View style={styles.titleAndActivity}>
          <Text style={styles.title} numberOfLines={2}>
            {journey.title}
          </Text>
          <Pill label={activity} />
        </View>

        {journey.description !== '' && (
          <Text style={styles.description} numberOfLines={2}>
            {journey.description}
          </Text>
        )}

        <View style={styles.dateAndSteps}>
          <Text style={styles.detail}>{startDate}</Text>
          <Text style={styles.detail}>{stepsCount}</Text>
        </View>
      </View>
    </CardPressable>
  )
}

/** With less room than this beside the pill, the title takes its own line. */
const TITLE_MIN_WIDTH = 92

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      width: 200,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    body: {
      flexGrow: 1,
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    titleAndActivity: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.sm,
      rowGap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.body,
      flexGrow: 1,
      flexShrink: 1,
      flexBasis: TITLE_MIN_WIDTH,
      color: theme.colors.primaryText,
    },
    description: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    dateAndSteps: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      columnGap: theme.spacing.sm,
      // Cards side by side stretch to one height; this keeps their last lines level.
      marginTop: 'auto',
    },
    detail: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
