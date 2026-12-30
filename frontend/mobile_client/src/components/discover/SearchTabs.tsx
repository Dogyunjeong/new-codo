import React from 'react'
import { useTranslation } from 'react-i18next'
import { UnderlineTabRow } from '../common/UnderlineTabRow'
import { searchTestIds } from './discoverTestIds'
import type { SearchTab } from './discoverTypes'

interface SearchTabsProps {
  activeTab: SearchTab
  onTabPress: (tab: SearchTab) => void
}

const SEARCH_TABS: SearchTab[] = ['journeys', 'people', 'steps']

export const SearchTabs: React.FC<SearchTabsProps> = ({ activeTab, onTabPress }) => {
  const { t } = useTranslation()

  return (
    <UnderlineTabRow
      tabs={SEARCH_TABS.map((tab) => ({
        id: tab,
        label: t(`discover.search.tabs.${tab}`),
        testID: searchTestIds.tab(tab),
      }))}
      activeTab={activeTab}
      onTabPress={onTabPress}
    />
  )
}
