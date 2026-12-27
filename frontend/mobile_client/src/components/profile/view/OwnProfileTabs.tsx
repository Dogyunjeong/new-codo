import React from 'react'
import { useTranslation } from 'react-i18next'
import { testIds } from '../../../constants/testIds'
import { ProfileTabId } from '../../../hooks/profile/profileData'
import { TabBar, TabBarTab } from '../../common'
import { profileViewTestIds } from './profileViewTestIds'

interface OwnProfileTabsProps {
  activeTab: ProfileTabId
  onTabPress: (tabId: ProfileTabId) => void
}

const TAB_IDS: ProfileTabId[] = ['mySteps', 'saved', 'related']

export const OwnProfileTabs: React.FC<OwnProfileTabsProps> = ({ activeTab, onTabPress }) => {
  const { t } = useTranslation()
  const tabs: TabBarTab<ProfileTabId>[] = TAB_IDS.map((tabId) => ({
    id: tabId,
    label: t(`profile.view.tabs.${tabId}`),
    testID: profileViewTestIds[tabId],
  }))

  return (
    <TabBar
      variant="underline"
      tabs={tabs}
      activeTab={activeTab}
      onTabPress={onTabPress}
      testID={testIds.profile.tabSelector}
    />
  )
}
