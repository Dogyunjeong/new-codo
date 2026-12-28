import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { JourneySummary } from '@base/shared-types'
import { testIds } from '../../constants/testIds'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { Button } from '../common/Button'
import { createTestIds } from './createTestIds'
import { JourneySelectorRow } from './JourneySelectorRow'
import type { JourneysForNewStep } from '../../hooks/create/useJourneysForNewStep'

interface JourneySelectorProps {
  journey: JourneySummary | null
  journeysState: JourneysForNewStep
  onPress: () => void
  onCreateJourney: () => void
  isDisabled: boolean
}

/** Names the journey the step goes to, and opens the sheet to pick another one. */
export const JourneySelector: React.FC<JourneySelectorProps> = ({
  journey,
  journeysState,
  onPress,
  onCreateJourney,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { journeys, isLoading, hasFailed, reload } = journeysState
  const isFailureShown = !journey && !isLoading && hasFailed

  useIosAnnouncement(isFailureShown ? t('create.journey.loadFailed') : null)

  if (!journey && isLoading) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('create.journey.loading')}
        aria-busy
      >
        <JourneySelectorRow
          leading={<ActivityIndicator size="small" color={theme.colors.primaryText} />}
          title={t('create.journey.loading')}
        />
      </View>
    )
  }

  if (isFailureShown) {
    return (
      <View accessibilityRole="alert" aria-live="polite">
        <JourneySelectorRow
          title={t('create.journey.loadFailed')}
          subtitle={t('create.loadFailedMessage')}
          trailing={
            <Button
              testID={testIds.common.retryButton}
              title={t('create.tryAgain')}
              variant="outline"
              size="small"
              disabled={isDisabled}
              onPress={reload}
            />
          }
        />
      </View>
    )
  }

  if (!journey && journeys.length === 0) {
    return (
      <Pressable
        testID={createTestIds.createFirstJourneyButton}
        accessibilityRole="button"
        accessibilityLabel={t('create.journey.createFirst')}
        accessibilityHint={t('create.journey.createFirstHint')}
        aria-disabled={isDisabled}
        disabled={isDisabled}
        onPress={() => onCreateJourney()}
        style={({ pressed }) => [pressed && styles.pressed, isDisabled && styles.disabled]}
      >
        <JourneySelectorRow
          title={t('create.journey.createFirst')}
          subtitle={t('create.journey.createFirstHint')}
          trailing={
            <FontAwesome6
              name="chevron-right"
              size={12}
              color={theme.colors.primaryText}
              solid
            />
          }
        />
      </Pressable>
    )
  }

  return (
    <Pressable
      testID={createTestIds.journeySelector}
      accessibilityRole="button"
      accessibilityLabel={
        journey
          ? t('create.journey.selectorLabel', { title: journey.title })
          : t('create.journey.choose')
      }
      aria-disabled={isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed, isDisabled && styles.disabled]}
    >
      <JourneySelectorRow
        title={journey ? journey.title : t('create.journey.choose')}
        trailing={
          <FontAwesome6 name="chevron-down" size={12} color={theme.colors.primaryText} solid />
        }
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
