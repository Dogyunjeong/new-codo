import React from 'react'
import { useTranslation } from 'react-i18next'
import { formatCount } from '../../common/formatCount'
import { UnderlineTabRow } from '../../common/UnderlineTabRow'
import { FollowListTab } from './followListTypes'
import { followTestIds } from './followTestIds'

interface FollowListTabsProps {
  activeTab: FollowListTab
  onTabPress: (tab: FollowListTab) => void
  /** Unknown until the lists have loaded */
  totals: Record<FollowListTab, number> | null
}

const TAB_TEST_IDS: Record<FollowListTab, string> = {
  following: followTestIds.followingTab,
  followers: followTestIds.followersTab,
}

const TABS: FollowListTab[] = ['following', 'followers']

export const FollowListTabs: React.FC<FollowListTabsProps> = ({
  activeTab,
  onTabPress,
  totals,
}) => {
  const { t, i18n } = useTranslation()

  const getLabel = (tab: FollowListTab) => {
    if (!totals) {
      return t(`profile.follow.list.tabs.${tab}`)
    }

    return t(`profile.follow.list.tabs.${tab}WithCount`, {
      total: formatCount(totals[tab], t, i18n.language),
    })
  }

  return (
    <UnderlineTabRow
      tabs={TABS.map((tab) => ({ id: tab, label: getLabel(tab), testID: TAB_TEST_IDS[tab] }))}
      activeTab={activeTab}
      onTabPress={onTabPress}
    />
  )
}
