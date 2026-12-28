import type { TFunction } from 'i18next'
import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { View } from 'react-native'
import { testIds } from '../../constants/testIds'
import { HOME_FEED_IDS, HomeFeedId } from '../../hooks/feed/homeFeeds'
import { UnderlineTabRow } from '../common/UnderlineTabRow'

interface HomeFeedTabsProps {
  selectedFeedId: HomeFeedId
  onFeedPress: (feedId: HomeFeedId) => void
}

const getFeedLabel = (feedId: HomeFeedId, t: TFunction): string => {
  switch (feedId) {
    case 'for-you':
      return t('feed.tabs.forYou')
    case 'following':
      return t('feed.tabs.following')
  }
}

export const HomeFeedTabs: React.FC<HomeFeedTabsProps> = ({ selectedFeedId, onFeedPress }) => {
  const { t } = useTranslation()
  const tabs = useMemo(
    () =>
      HOME_FEED_IDS.map((feedId) => ({
        id: feedId,
        label: getFeedLabel(feedId, t),
        testID: testIds.feed.tab(feedId),
      })),
    [t],
  )

  return (
    // The shared tab row has no label of its own.
    <View role="group" aria-label={t('feed.tabs.label')}>
      <UnderlineTabRow
        tabs={tabs}
        activeTab={selectedFeedId}
        onTabPress={onFeedPress}
        testID={testIds.feed.tabBar}
      />
    </View>
  )
}
