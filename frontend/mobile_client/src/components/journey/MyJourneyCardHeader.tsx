import type { OwnJourney } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors } from '../cards/cardColors'
import { CardPressable } from '../cards/CardPressable'
import { getLastStepCaption } from './getLastStepCaption'
import { getMyJourneyLabel } from './getMyJourneyLabel'
import { JourneyActivityBadge } from './JourneyActivityBadge'
import { myJourneysTestIds } from './myJourneysTestIds'

interface MyJourneyCardHeaderProps {
  journey: OwnJourney
  onPress: () => void
}

/** The journey's name where a post card names its author. */
export const MyJourneyCardHeader: React.FC<MyJourneyCardHeaderProps> = ({ journey, onPress }) => {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const lastStepCaption = getLastStepCaption(journey, t, i18n.language)

  return (
    <CardPressable
      style={styles.header}
      onPress={onPress}
      accessibilityLabel={getMyJourneyLabel(journey, lastStepCaption, t)}
      accessibilityHint={t('common.cards.openJourneyHint')}
      testID={myJourneysTestIds.journeyCard(journey.id)}
    >
      <View style={styles.texts}>
        <View style={styles.nameRow}>
          <Text numberOfLines={2} style={styles.name}>
            {journey.title}
          </Text>
          {journey.isPrivate && (
            <FontAwesome6 name="lock" size={12} color={theme.colors.secondaryText} solid />
          )}
        </View>
        <Text style={styles.caption}>{lastStepCaption}</Text>
      </View>
      <JourneyActivityBadge activity={journey.activity} stepsCount={journey.stepsCount} />
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      minHeight: 61,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: getCardColors(theme).divider,
    },
    texts: {
      flex: 1,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    name: {
      ...theme.typography.body,
      flexShrink: 1,
      fontSize: 16,
      lineHeight: 22,
      color: theme.colors.primaryText,
    },
    caption: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
