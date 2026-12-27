import type { JourneySummary } from '@base/shared-types'
import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { useAuth } from '../../contexts/AuthContext'
import { useIosAnnouncement } from '../../hooks/create/useIosAnnouncement'
import type { JourneysForNewStep } from '../../hooks/create/useJourneysForNewStep'
import { useTheme } from '../../hooks/useTheme'
import { Avatar } from '../common/Avatar'
import { Button } from '../common/Button'
import { createTestIds } from './createTestIds'
import { JourneySelectorRow } from './JourneySelectorRow'
import { JourneyTile } from './JourneyTile'

interface JourneySelectorProps {
  /** The journey the step will belong to */
  journey: JourneySummary | null
  journeysState: JourneysForNewStep
  /** Opens the list of journeys. */
  onPress: () => void
  onCreateJourney: () => void
  isDisabled: boolean
}

export const JourneySelector: React.FC<JourneySelectorProps> = ({
  journey,
  journeysState,
  onPress,
  onCreateJourney,
  isDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const { user } = useAuth()
  const { journeys, isLoading, hasFailed, reload } = journeysState
  const isFailureShown = !journey && !isLoading && hasFailed

  useIosAnnouncement(isFailureShown ? t('create.journey.loadFailed') : null)

  // A chosen journey stays in view while the list loads again.
  if (!journey && isLoading) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('create.journey.loading')}
        aria-busy
      >
        <JourneySelectorRow
          leading={<ActivityIndicator style={styles.leadingIcon} color={theme.colors.primaryText} />}
          title={t('create.journey.loading')}
        />
      </View>
    )
  }

  if (isFailureShown) {
    return (
      <View accessibilityRole="alert" aria-live="polite">
        <JourneySelectorRow
          leading={
            <View style={styles.leadingIcon} aria-hidden>
              <FontAwesome6
                name="triangle-exclamation"
                size={16}
                color={theme.colors.primaryText}
                solid
              />
            </View>
          }
          title={t('create.journey.loadFailed')}
          subtitle={t('create.loadFailedMessage')}
          trailing={
            <Button
              testID={testIds.common.retryButton}
              title={t('create.tryAgain')}
              variant="outline"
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
        onPress={() => onCreateJourney()}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={t('create.journey.createFirst')}
        accessibilityHint={t('create.journey.createFirstHint')}
        aria-disabled={isDisabled}
        style={({ pressed }) => [pressed && styles.pressed, isDisabled && styles.disabled]}
      >
        <JourneySelectorRow
          leading={<JourneyTile />}
          title={t('create.journey.createFirst')}
          subtitle={t('create.journey.createFirstHint')}
          trailing={
            <FontAwesome6 name="chevron-right" size={14} color={theme.colors.primaryText} solid />
          }
        />
      </Pressable>
    )
  }

  const category = journey && t(`common.categories.${journey.category}`)

  return (
    <Pressable
      testID={createTestIds.journeySelector}
      onPress={() => onPress()}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={
        journey
          ? t('create.journey.selectorLabel', { title: journey.title })
          : t('create.journey.choose')
      }
      aria-disabled={isDisabled}
      style={({ pressed }) => [pressed && styles.pressed, isDisabled && styles.disabled]}
    >
      <JourneySelectorRow
        leading={
          <Avatar size="medium" src={user?.photoURL ?? undefined} name={user?.displayName ?? ''} />
        }
        title={journey?.title ?? t('create.journey.choose')}
        subtitle={category ? t('create.journey.category', { category }) : undefined}
        trailing={
          <FontAwesome6 name="chevron-down" size={14} color={theme.colors.primaryText} solid />
        }
      />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  leadingIcon: {
    width: 32,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.5,
  },
})
