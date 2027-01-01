import React from 'react'
import { useTranslation } from 'react-i18next'
import { HomeFeedState } from '../../hooks/feed/homeFeedState'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { feedTestIds } from '../feed/feedTestIds'
import { HomeFeedLoading } from './HomeFeedLoading'

interface HomeFeedPlaceholderProps {
  feed: HomeFeedState
  onRetry: () => void
  onDiscoverPress: () => void
  onAddStepPress: () => void
}

/** What Home shows in place of post cards. */
export const HomeFeedPlaceholder: React.FC<HomeFeedPlaceholderProps> = ({
  feed,
  onRetry,
  onDiscoverPress,
  onAddStepPress,
}) => {
  const { t } = useTranslation()

  if (feed.status === 'loading') {
    return <HomeFeedLoading skeletonsCount={2} testID={feedTestIds.home.loading} />
  }

  if (feed.status === 'failed') {
    return (
      <ErrorState
        title={t('home.loadFailed')}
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

  if (feed.feedId === 'for-you') {
    return (
      <EmptyState
        iconName="mountain"
        title={t('home.emptyForYou.title')}
        message={t('home.emptyForYou.message')}
        actionLabel={t('home.emptyForYou.action')}
        onActionPress={onAddStepPress}
        testID={feedTestIds.home.empty}
      />
    )
  }

  return (
    <EmptyState
      iconName="mountain"
      title={t('home.emptyCategory.title', { category: t(`common.categories.${feed.feedId}`) })}
      message={t('home.emptyCategory.message')}
      actionLabel={t('home.emptyCategory.action')}
      onActionPress={onAddStepPress}
      testID={feedTestIds.home.empty}
    />
  )
}
