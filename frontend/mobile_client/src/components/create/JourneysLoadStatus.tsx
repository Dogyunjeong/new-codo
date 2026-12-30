import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { useIosAnnouncement } from '../../hooks/useIosAnnouncement'
import { useTheme } from '../../hooks/useTheme'
import { Button } from '../common/Button'
import { JourneySelectorRow } from './JourneySelectorRow'

interface JourneysLoadStatusProps {
  /** False after loading failed */
  isLoading: boolean
  onRetry: () => void
  isRetryDisabled: boolean
}

/** Stands in for the journey selector while there are no journeys to choose from yet. */
export const JourneysLoadStatus: React.FC<JourneysLoadStatusProps> = ({
  isLoading,
  onRetry,
  isRetryDisabled,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()

  useIosAnnouncement(isLoading ? null : t('create.journey.loadFailed'))

  if (isLoading) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('create.journey.loading')}
        aria-busy
      >
        <JourneySelectorRow
          leading={
            <ActivityIndicator size="small" color={theme.colors.primaryText} style={styles.icon} />
          }
          title={t('create.journey.loading')}
        />
      </View>
    )
  }

  return (
    <View accessibilityRole="alert" aria-live="polite">
      <JourneySelectorRow
        leading={
          <View style={styles.icon} aria-hidden>
            <FontAwesome6
              name="triangle-exclamation"
              size={16}
              color={theme.colors.primaryText}
              solid
            />
          </View>
        }
        title={t('create.journey.loadFailed')}
        subtitle={t('common.error.message')}
        trailing={
          <Button
            testID={testIds.common.retryButton}
            title={t('create.tryAgain')}
            variant="outline"
            size="small"
            disabled={isRetryDisabled}
            onPress={onRetry}
          />
        }
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // As wide as the picture that the loaded selector starts with.
  icon: {
    width: 40,
    alignItems: 'center',
  },
})
