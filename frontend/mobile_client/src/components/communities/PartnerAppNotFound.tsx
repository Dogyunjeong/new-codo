import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView } from 'react-native'
import { EmptyState } from '../common/EmptyState'
import { partnerAppTestIds } from './communityTestIds'

export const PartnerAppNotFound: React.FC = () => {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <ScrollView>
      <EmptyState
        testID={partnerAppTestIds.notFound}
        title={t('partnerApp.notFound.title', { appName: t('common.appName') })}
        message={t('partnerApp.notFound.message')}
        actionLabel={t('common.actions.goHome')}
        onActionPress={() => router.dismissTo('/')}
      />
    </ScrollView>
  )
}
