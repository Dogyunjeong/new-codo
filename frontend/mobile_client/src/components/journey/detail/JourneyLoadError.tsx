import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView } from 'react-native'
import { ErrorState } from '../../common/ErrorState'
import { journeyTestIds } from '../journeyTestIds'

interface JourneyLoadErrorProps {
  onRetry: () => void
}

export const JourneyLoadError: React.FC<JourneyLoadErrorProps> = ({ onRetry }) => {
  const { t } = useTranslation()

  return (
    <ScrollView>
      <ErrorState
        testID={journeyTestIds.detail.error}
        title={t('journey.detail.loadError')}
        onRetry={onRetry}
      />
    </ScrollView>
  )
}
