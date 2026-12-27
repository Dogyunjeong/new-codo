import type { JourneySummary } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'
import { createTestIds } from './createTestIds'
import { JourneyTile } from './JourneyTile'

interface JourneyOptionProps {
  journey: JourneySummary
  isSelected: boolean
  onSelect: (journeyId: string) => void
}

/** One journey in the sheet, as a radio button. */
export const JourneyOption: React.FC<JourneyOptionProps> = ({ journey, isSelected, onSelect }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const details = t('create.journey.optionDetails', {
    category: t(`common.categories.${journey.category}`),
    stepsCount: t('common.stepsCount', { count: journey.stepsCount }),
  })
  // A journey without steps is not going on yet, so it has no badge.
  const activity =
    journey.stepsCount > 0 ? t(`common.cards.journeyActivity.${journey.activity}`) : ''

  return (
    <Pressable
      testID={createTestIds.journeyOption(journey.id)}
      onPress={() => onSelect(journey.id)}
      accessibilityRole="radio"
      accessibilityLabel={[journey.title, details, activity].filter(Boolean).join(', ')}
      aria-checked={isSelected}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <JourneyTile journey={journey} />
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {journey.title}
        </Text>
        <Text style={styles.details}>{details}</Text>
      </View>
      {activity !== '' && (
        <Pill
          label={activity}
          backgroundColor={journey.activity === 'ongoing' ? theme.colors.border : undefined}
        />
      )}
      <View style={styles.tick}>
        {isSelected && (
          <FontAwesome6 name="check" size={16} color={theme.colors.primaryText} solid />
        )}
      </View>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 56,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
    },
    pressed: {
      opacity: 0.7,
    },
    texts: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    details: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
    // Keeps its width without a tick, so the badges stay in line.
    tick: {
      width: 16,
      alignItems: 'center',
    },
  })
