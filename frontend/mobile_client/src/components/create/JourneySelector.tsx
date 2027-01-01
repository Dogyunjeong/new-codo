import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { JourneySummary } from '@base/shared-types'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../hooks/useTheme'
import { Avatar } from '../common/Avatar'
import { createTestIds } from './createTestIds'
import { FadingPressable } from './FadingPressable'
import { JourneySelectorRow } from './JourneySelectorRow'
import { JourneysLoadStatus } from './JourneysLoadStatus'
import { JourneyTile } from './JourneyTile'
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
  const { user } = useAuth()
  const { journeys, isLoading, hasFailed, reload } = journeysState

  if (!journey && (isLoading || hasFailed)) {
    return (
      <JourneysLoadStatus isLoading={isLoading} onRetry={reload} isRetryDisabled={isDisabled} />
    )
  }

  if (!journey && journeys.length === 0) {
    return (
      <FadingPressable
        testID={createTestIds.createFirstJourneyButton}
        accessibilityRole="button"
        accessibilityLabel={t('create.journey.createFirst')}
        accessibilityHint={t('create.journey.createFirstHint')}
        isDisabled={isDisabled}
        onPress={() => onCreateJourney()}
      >
        <JourneySelectorRow
          leading={<JourneyTile />}
          title={t('create.journey.createFirst')}
          subtitle={t('create.journey.createFirstHint')}
          trailing={
            <FontAwesome6 name="chevron-right" size={14} color={theme.colors.primaryText} solid />
          }
        />
      </FadingPressable>
    )
  }

  const category = journey && t(`common.categories.${journey.category}`)

  return (
    <FadingPressable
      testID={createTestIds.journeySelector}
      accessibilityRole="button"
      accessibilityLabel={
        journey
          ? t('create.journey.selectorLabel', { title: journey.title })
          : t('create.journey.choose')
      }
      isDisabled={isDisabled}
      onPress={() => onPress()}
    >
      <JourneySelectorRow
        leading={
          <Avatar size="large" src={user?.photoURL ?? undefined} name={user?.displayName ?? ''} />
        }
        title={journey ? journey.title : t('create.journey.choose')}
        subtitle={category ? t('create.journey.category', { category }) : undefined}
        trailing={
          <FontAwesome6 name="chevron-down" size={14} color={theme.colors.primaryText} solid />
        }
      />
    </FadingPressable>
  )
}
