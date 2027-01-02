import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView } from 'react-native'
import { useGoBackOr } from '../../hooks/useGoBackOr'
import { EmptyState } from '../common/EmptyState'
import { ScreenFrame } from '../common/ScreenFrame'
import { ScreenHeader } from '../common/ScreenHeader'
import { CommunitySteps } from './CommunitySteps'
import { communityTestIds } from './communityTestIds'
import { findCommunityId } from './communityValues'

interface CommunityScreenProps {
  /** From the address, so it may not be a community. */
  communityId: string
}

export const CommunityScreen: React.FC<CommunityScreenProps> = ({
  communityId: communityIdParam,
}) => {
  const { t } = useTranslation()
  const router = useRouter()
  const handleBackPress = useGoBackOr('/(tabs)/discover')
  const communityId = findCommunityId(communityIdParam)

  if (!communityId) {
    return (
      <ScreenFrame testID={communityTestIds.screen}>
        <ScreenHeader title={t('community.notFound.screenTitle')} onBackPress={handleBackPress} />
        <ScrollView>
          <EmptyState
            testID={communityTestIds.notFound}
            title={t('community.notFound.title')}
            message={t('community.notFound.message')}
            actionLabel={t('common.actions.goHome')}
            onActionPress={() => router.dismissTo('/')}
          />
        </ScrollView>
      </ScreenFrame>
    )
  }

  return (
    <ScreenFrame testID={communityTestIds.screen}>
      <ScreenHeader title={t(`community.names.${communityId}`)} onBackPress={handleBackPress} />
      <CommunitySteps communityId={communityId} />
    </ScreenFrame>
  )
}
