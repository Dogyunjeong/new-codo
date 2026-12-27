import { useMemo, useState } from 'react'
import type { SearchTab } from '../../components/discover/discoverTypes'
import { useBlockedUserIds } from './useBlockedUserIds'
import { SearchState, useSearchResults } from './useSearchResults'
import { withoutBlockedPeople } from './withoutBlockedPeople'

/** Text of only `#` or `@` has nothing to search for yet. */
const getSearchText = (inputText: string) => {
  const trimmedText = inputText.trim()

  return /^[#@\s]*$/.test(trimmedText) ? '' : trimmedText
}

const isHashtagText = (inputText: string) => inputText.trimStart().startsWith('#')

const hideBlockedPeople = (
  searchState: SearchState,
  blockedUserIds: ReadonlySet<string>,
): SearchState => {
  if (searchState.status !== 'loaded') {
    return searchState
  }

  return { ...searchState, results: withoutBlockedPeople(searchState.results, blockedUserIds) }
}

/** What the person typed, the tab they are on, and what was found. */
export const useSearch = () => {
  const [inputText, setInputText] = useState('')
  const [activeTab, setActiveTab] = useState<SearchTab>('journeys')
  const [tabBeforeHashtag, setTabBeforeHashtag] = useState<SearchTab>('journeys')
  const searchText = getSearchText(inputText)
  const blockedUserIds = useBlockedUserIds()
  const {
    searchState: loadedSearchState,
    searchNow,
    retrySearch,
  } = useSearchResults(searchText)
  const searchState = useMemo(
    () => hideBlockedPeople(loadedSearchState, blockedUserIds),
    [blockedUserIds, loadedSearchState],
  )

  const changeInputText = (nextInputText: string) => {
    const wasHashtag = isHashtagText(inputText)
    const isHashtag = isHashtagText(nextInputText)

    // Only when the text becomes a hashtag, so the person can still switch tabs while typing it.
    if (isHashtag && !wasHashtag) {
      setTabBeforeHashtag(activeTab)
      setActiveTab('steps')
    }

    // Steps are found by hashtag only, so other text would find nothing there.
    if (wasHashtag && !isHashtag && activeTab === 'steps') {
      setActiveTab(tabBeforeHashtag)
    }

    setInputText(nextInputText)
  }

  return {
    inputText,
    changeInputText,
    searchText,
    activeTab,
    setActiveTab,
    searchState,
    searchNow,
    retrySearch,
  }
}
