import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { JourneyCover } from '../cards/JourneyCover'
import { JourneyPressable } from '../cards/JourneyPressable'
import { ShortenedText } from '../common/ShortenedText'
import { getJourneyActivityLabel } from '../journey/getJourneyActivityLabel'
import { JourneyActivityBadge } from '../journey/JourneyActivityBadge'
import type { JourneyWithOwner } from './discoverTypes'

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
    <JourneyPressable
      testID={testID}
      onPress={onPress}
      labelParts={[
        journey.title,
        category,
        getJourneyActivityLabel(journey, t),
        journey.description,
        t('discover.journeyOwner', { name: owner.displayName }),
        stepsCount,
      ]}
      style={styles.card}
    >
      <View style={styles.cover}>
        <JourneyCover journey={journey} />
      </View>

      <View style={styles.body}>
        <ShortenedText style={styles.title} maxLines={2}>
          {journey.title}
        </ShortenedText>
        <View style={styles.line}>
          <Text style={styles.detail}>{category}</Text>
          <JourneyActivityBadge activity={journey.activity} stepsCount={journey.stepsCount} />
        </View>
        {journey.description !== '' && (
          <ShortenedText style={styles.detail} maxLines={2}>
            {journey.description}
          </ShortenedText>
        )}
        <View style={[styles.line, styles.lastLine]}>
          <ShortenedText style={[styles.detail, styles.ownerName]} maxLines={1}>
            {owner.displayName}
          </ShortenedText>
          <Text style={styles.detail}>{stepsCount}</Text>
        </View>
      </View>
    </JourneyPressable>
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
