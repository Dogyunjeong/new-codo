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
  onDiscoverPress: () => void
}

/** What Home shows in place of stories. */
export const HomeFeedPlaceholder: React.FC<HomeFeedPlaceholderProps> = ({
  feed,
  onRetry,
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
        title={t('home.emptyFollowing.title')}
        message={t('home.emptyFollowing.message')}
        actionLabel={t('home.emptyFollowing.action')}
        onActionPress={onDiscoverPress}
        testID={feedTestIds.home.empty}
      />
    )
  }

  return (
    <EmptyState
      iconName="mountain"
      title={t('home.emptyForYou.title')}
      message={t('home.emptyForYou.message')}
      testID={feedTestIds.home.empty}
    />
  )
}
