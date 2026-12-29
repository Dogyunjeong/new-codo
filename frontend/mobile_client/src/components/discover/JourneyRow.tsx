import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { JourneyCover } from '../cards/JourneyCover'
import { JourneyPressable } from '../cards/JourneyPressable'
import { ShortenedText } from '../common/ShortenedText'
import { getJourneyActivityLabel } from '../journey/getJourneyActivityLabel'
import { JourneyActivityBadge } from '../journey/JourneyActivityBadge'
import type { JourneyWithOwner } from './discoverTypes'

interface JourneyRowProps extends JourneyWithOwner {
  onPress: () => void
  testID?: string
}

export const JourneyRow: React.FC<JourneyRowProps> = ({ journey, owner, onPress, testID }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)
  const stepsCount = t('common.stepsCount', { count: journey.stepsCount })

  return (
    <JourneyPressable
      testID={testID}
      onPress={onPress}
      labelParts={[
        journey.title,
        owner.displayName,
        stepsCount,
        getJourneyActivityLabel(journey, t),
      ]}
      style={styles.row}
    >
      <View style={styles.cover}>
        <JourneyCover journey={journey} />
      </View>
      <View style={styles.texts}>
        <ShortenedText style={styles.title} maxLines={2}>
          {journey.title}
        </ShortenedText>
        <ShortenedText style={styles.ownerAndSteps} maxLines={2}>
          {[owner.displayName, stepsCount].join(' • ')}
        </ShortenedText>
      </View>
      <JourneyActivityBadge activity={journey.activity} stepsCount={journey.stepsCount} />
    </JourneyPressable>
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
