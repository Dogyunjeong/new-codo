import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView } from 'react-native'
import { EmptyState } from '../../common/EmptyState'
import { journeyTestIds } from '../journeyTestIds'

/** For a journey that was deleted or is someone else's private one. */
export const JourneyNotAvailable: React.FC = () => {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <ScrollView>
      <EmptyState
        testID={journeyTestIds.detail.notAvailable}
        iconName="lock"
        title={t('journey.detail.notAvailable.title')}
        message={t('journey.detail.notAvailable.message')}
        actionLabel={t('common.actions.goHome')}
        onActionPress={() => router.dismissTo('/')}
      />
    </ScrollView>
  )
}
