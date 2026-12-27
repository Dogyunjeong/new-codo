import React from 'react'
import { useTranslation } from 'react-i18next'
import { HomeFeedState } from '../../hooks/feed/homeFeedState'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { FeedLoading } from './FeedLoading'
import { feedTestIds } from './feedTestIds'

interface HomeFeedPlaceholderProps {
  feed: HomeFeedState
  onRetry: () => void
  onAddStepPress: () => void
  onDiscoverPress: () => void
}

/** What Home shows in place of steps. */
export const HomeFeedPlaceholder: React.FC<HomeFeedPlaceholderProps> = ({
  feed,
  onRetry,
  onAddStepPress,
  onDiscoverPress,
}) => {
  const { t } = useTranslation()

  if (feed.status === 'loading') {
    return <FeedLoading skeletonsCount={2} testID={feedTestIds.home.loading} />
  }

  if (feed.status === 'failed') {
    return (
      <ErrorState
        title={t('feed.error.title')}
        onRetry={onRetry}
        testID={feedTestIds.home.error}
      />
    )
  }

  // More steps are on their way, and the list's footer shows that.
  if (feed.nextCursor) {
    return null
  }

  if (feed.feedId === 'following') {
    return (
      <EmptyState
        iconName="user-group"
        title={t('feed.emptyFollowing.title')}
        message={t('feed.emptyFollowing.message')}
        actionLabel={t('feed.emptyFollowing.action')}
        onActionPress={onDiscoverPress}
        testID={feedTestIds.home.empty}
      />
    )
  }

  return (
    <EmptyState
      iconName="mountain"
      title={t('feed.empty.title')}
      message={t('feed.empty.message')}
      actionLabel={t('feed.empty.action')}
      onActionPress={onAddStepPress}
      testID={feedTestIds.home.empty}
    />
  )
}
