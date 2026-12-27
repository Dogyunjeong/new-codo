import type { JourneyCategory } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import type { SearchState } from '../../hooks/discover/useSearchResults'
import { EmptyState } from '../common/EmptyState'
import { ErrorState } from '../common/ErrorState'
import { searchTestIds } from './discoverTestIds'
import type { PersonListItem, SearchTab } from './discoverTypes'
import { SearchLoadingView } from './SearchLoadingView'
import { SearchResultList } from './SearchResultList'
import { SearchStartView } from './SearchStartView'

interface SearchContentProps {
  searchState: SearchState
  searchText: string
  tab: SearchTab
  onCategoryPress: (category: JourneyCategory) => void
  onFollowPress: (person: PersonListItem) => void
  onRetryPress: () => void
}

/** Everything below the search bar and the tabs. */
export const SearchContent: React.FC<SearchContentProps> = ({
  searchState,
  searchText,
  tab,
  onCategoryPress,
  onFollowPress,
  onRetryPress,
}) => {
  const { t } = useTranslation()

  switch (searchState.status) {
    case 'start':
      return <SearchStartView onCategoryPress={onCategoryPress} />
    case 'loading':
      return <SearchLoadingView tab={tab} />
    case 'error':
      return <ErrorState title={t('discover.search.errorTitle')} onRetry={onRetryPress} />
    case 'loaded': {
      const { results } = searchState

      if (results[tab].length === 0) {
        return (
          <EmptyState
            testID={searchTestIds.emptyState}
            iconName="magnifying-glass"
            title={t(`discover.search.empty.${tab}.title`, { query: searchText })}
            message={t(`discover.search.empty.${tab}.message`)}
          />
        )
      }

      return <SearchResultList tab={tab} results={results} onFollowPress={onFollowPress} />
    }
  }
}
