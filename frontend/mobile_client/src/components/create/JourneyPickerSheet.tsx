import type { JourneySummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { BottomSheet } from '../common/BottomSheet'
import { createTestIds } from './createTestIds'
import { JourneyOption } from './JourneyOption'
import { JourneyTile } from './JourneyTile'

interface JourneyPickerSheetProps {
  isVisible: boolean
  journeys: JourneySummary[]
  selectedJourneyId: string | null
  onSelect: (journeyId: string) => void
  onCreateJourney: () => void
  /** Also called when a journey is chosen or a new one is started. */
  onClose: () => void
}

export const JourneyPickerSheet: React.FC<JourneyPickerSheetProps> = ({
  isVisible,
  journeys,
  selectedJourneyId,
  onSelect,
  onCreateJourney,
  onClose,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  const handleSelect = (journeyId: string) => {
    onSelect(journeyId)
    onClose()
  }

  const handleCreateJourney = () => {
    onClose()
    onCreateJourney()
  }

  return (
    <BottomSheet
      testID={createTestIds.journeySheet}
      isVisible={isVisible}
      title={t('create.journey.choose')}
      onClose={onClose}
    >
      <View accessibilityRole="radiogroup" accessibilityLabel={t('create.journey.choose')}>
        {journeys.map((journey) => (
          <JourneyOption
            key={journey.id}
            journey={journey}
            isSelected={journey.id === selectedJourneyId}
            onSelect={handleSelect}
          />
        ))}
      </View>

      <Pressable
        testID={createTestIds.newJourneyButton}
        onPress={handleCreateJourney}
        accessibilityRole="button"
        accessibilityLabel={t('create.journey.new')}
        style={({ pressed }) => [styles.newJourney, pressed && styles.pressed]}
      >
        <JourneyTile />
        <Text style={styles.newJourneyTitle}>{t('create.journey.new')}</Text>
      </Pressable>
    </BottomSheet>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    newJourney: {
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
    newJourneyTitle: {
      ...theme.typography.body,
      flex: 1,
      fontSize: 16,
      color: theme.colors.primaryText,
    },
  })
