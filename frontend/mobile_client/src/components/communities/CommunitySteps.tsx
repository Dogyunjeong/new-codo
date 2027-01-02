import type { CommunityId } from '@base/shared-types'
import { useRouter } from 'expo-router'
import React, { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { FeedService } from '../../services/FeedService'
import { EmptyState } from '../common/EmptyState'
import { CommunitySummary } from './CommunitySummary'
import { communityTestIds } from './communityTestIds'
import { StepFeedList } from './StepFeedList'

interface CommunityStepsProps {
  communityId: CommunityId
}

export const CommunitySteps: React.FC<CommunityStepsProps> = ({ communityId }) => {
  const { t } = useTranslation()
  const router = useRouter()

  const loadPage = useCallback(
    (cursor?: string) => FeedService.getInstance().getCommunitySteps(communityId, cursor),
    [communityId],
  )

  return (
    <StepFeedList
      testID={communityTestIds.steps}
      getStepTestID={communityTestIds.step}
      loadPage={loadPage}
      header={<CommunitySummary communityId={communityId} />}
      stepsTitle={t('community.stepsTitle')}
      errorTitle={t('community.errorTitle')}
      refreshFailedMessage={t('community.refreshFailed')}
      emptyState={
        <EmptyState
          testID={communityTestIds.emptyState}
          title={t('community.empty.title', { community: t(`community.names.${communityId}`) })}
          message={t('community.empty.message')}
          actionLabel={t('community.empty.action')}
          onActionPress={() => router.push('/journey-form')}
        />
      }
    />
  )
}
