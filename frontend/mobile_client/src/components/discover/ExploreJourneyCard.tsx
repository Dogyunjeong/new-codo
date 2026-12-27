import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { JourneyCover } from '../cards/JourneyCover'
import type { JourneyWithOwner } from './discoverTypes'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'
import { JourneyActivityBadge } from './JourneyActivityBadge'

interface ExploreJourneyCardProps extends JourneyWithOwner {
  onPress: () => void
  testID: string
}

/** Someone else's journey: unlike the profile's JourneyCard it names the owner and category. */
export const ExploreJourneyCard: React.FC<ExploreJourneyCardProps> = ({
  journey,
  owner,
  onPress,
  testID,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const category = t(`common.categories.${journey.category}`)
  const stepsCount = t('common.stepsCount', { count: journey.stepsCount })

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={[
        journey.title,
        category,
        getJourneyActivityLabel(journey, t),
        journey.description,
        t('discover.journeyOwner', { name: owner.displayName }),
        stepsCount,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
      style={styles.card}
    >
      <View style={styles.cover}>
        <JourneyCover journey={journey} />
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {journey.title}
        </Text>
        <View style={styles.line}>
          <Text style={styles.detail}>{category}</Text>
          <JourneyActivityBadge journey={journey} />
        </View>
        {journey.description !== '' && (
          <Text style={styles.detail} numberOfLines={2}>
            {journey.description}
          </Text>
        )}
        <View style={[styles.line, styles.lastLine]}>
          <Text style={[styles.detail, styles.ownerName]} numberOfLines={1}>
            {owner.displayName}
          </Text>
          <Text style={styles.detail}>{stepsCount}</Text>
        </View>
      </View>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: {
      width: 240,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
      overflow: 'hidden',
    },
    // JourneyCover is almost square; this shows its middle.
    cover: {
      height: 144,
      justifyContent: 'center',
      overflow: 'hidden',
    },
    body: {
      flexGrow: 1,
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
    },
    title: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    line: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: theme.spacing.sm,
    },
    // Cards side by side stretch to one height; this keeps their last lines level.
    lastLine: {
      marginTop: 'auto',
    },
    detail: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    ownerName: {
      flexShrink: 1,
    },
  })
