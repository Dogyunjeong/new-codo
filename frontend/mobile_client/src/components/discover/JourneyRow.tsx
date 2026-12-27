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

interface JourneyRowProps extends JourneyWithOwner {
  onPress: () => void
  testID?: string
}

export const JourneyRow: React.FC<JourneyRowProps> = ({ journey, owner, onPress, testID }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const stepsCount = t('common.stepsCount', { count: journey.stepsCount })

  return (
    <CardPressable
      testID={testID}
      onPress={onPress}
      accessibilityLabel={[
        journey.title,
        owner.displayName,
        stepsCount,
        getJourneyActivityLabel(journey, t),
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('common.cards.openJourneyHint')}
      style={styles.row}
    >
      <View style={styles.cover}>
        <JourneyCover journey={journey} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {journey.title}
        </Text>
        <Text style={styles.ownerAndSteps} numberOfLines={2}>
          {[owner.displayName, stepsCount].join(' • ')}
        </Text>
      </View>
      <JourneyActivityBadge journey={journey} />
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 80,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    cover: {
      width: 64,
      borderRadius: theme.borderRadius.lg,
      overflow: 'hidden',
    },
    texts: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    ownerAndSteps: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
