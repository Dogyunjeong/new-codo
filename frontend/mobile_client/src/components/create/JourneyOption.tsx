import type { JourneySummary } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useTextBesideOthersStyle } from '../../hooks/useTextBesideOthersStyle'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'
import { SheetRow } from '../common/SheetRow'
import { ShortenedText } from '../common/ShortenedText'
import { createTestIds } from './createTestIds'
import { JourneyTile } from './JourneyTile'

interface JourneyOptionProps {
  journey: JourneySummary
  isSelected: boolean
  onSelect: (journeyId: string) => void
}

/** With less room than this beside the badge, the badge takes its own line. */
const TEXTS_MIN_WIDTH = 140

/** One journey in the sheet, as a radio button. */
export const JourneyOption: React.FC<JourneyOptionProps> = ({ journey, isSelected, onSelect }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const textsBesideBadge = useTextBesideOthersStyle(TEXTS_MIN_WIDTH)
  const details = t('create.journey.optionDetails', {
    category: t(`common.categories.${journey.category}`),
    stepsCount: t('common.stepsCount', { count: journey.stepsCount }),
  })
  // A journey without steps is not going on yet, so it has no badge.
  const activity =
    journey.stepsCount > 0 ? t(`common.cards.journeyActivity.${journey.activity}`) : ''

  return (
    <SheetRow
      pressedLook="faded"
      testID={createTestIds.journeyOption(journey.id)}
      onPress={() => onSelect(journey.id)}
      accessibilityRole="radio"
      accessibilityLabel={[journey.title, details, activity].filter(Boolean).join(', ')}
      aria-checked={isSelected}
    >
      <JourneyTile journey={journey} />
      <View style={styles.textsAndBadge}>
        <View style={textsBesideBadge}>
          <ShortenedText style={styles.title} maxLines={2}>
            {journey.title}
          </ShortenedText>
          <Text style={styles.details}>{details}</Text>
        </View>
        {activity !== '' && (
          <Pill
            label={activity}
            backgroundColor={journey.activity === 'ongoing' ? theme.colors.border : undefined}
          />
        )}
      </View>
      <View style={styles.tick}>
        {isSelected && (
          <FontAwesome6 name="check" size={16} color={theme.colors.primaryText} solid />
        )}
      </View>
    </SheetRow>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    textsAndBadge: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: theme.spacing.md,
      rowGap: theme.spacing.xs,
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
