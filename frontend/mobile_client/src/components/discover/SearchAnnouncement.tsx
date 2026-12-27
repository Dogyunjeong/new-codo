import type { TFunction } from 'i18next'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchState } from '../../hooks/discover/useSearchResults'
import type { SearchTab } from './discoverTypes'
import { PoliteAnnouncement } from './PoliteAnnouncement'

interface SearchAnnouncementProps {
  searchState: SearchState
  searchText: string
  tab: SearchTab
}

const getAnnouncement = (
  { searchState, searchText, tab }: SearchAnnouncementProps,
  t: TFunction,
) => {
  if (searchState.status !== 'loaded') {
    return ''
  }

  const count = searchState.results[tab].length

  if (count === 0) {
    return t(`discover.search.empty.${tab}.title`, { query: searchText })
  }

  return t('discover.search.resultsCount', { count })
}

/** Tells screen readers how many results the current tab has. */
export const SearchAnnouncement: React.FC<SearchAnnouncementProps> = (props) => {
  const { t } = useTranslation()

  return <PoliteAnnouncement message={getAnnouncement(props, t)} />
}
