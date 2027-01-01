import type { PersonListItem } from '../../components/discover/discoverTypes'
import { useFollowToggle } from './useFollowToggle'
import type { SearchState } from './useSearchResults'

const NO_PEOPLE: PersonListItem[] = []

const getFoundPeople = (searchState: SearchState) =>
  searchState.status === 'loaded' ? searchState.results.people : NO_PEOPLE

const withPeople = (searchState: SearchState, people: PersonListItem[]): SearchState => {
  if (searchState.status !== 'loaded') {
    return searchState
  }

  return { ...searchState, results: { ...searchState.results, people } }
}

/** Following and unfollowing the people that a search found. */
export const useSearchFollows = (loadedSearchState: SearchState) => {
  const { people, onFollowPress, unfollowDialog } = useFollowToggle(
    getFoundPeople(loadedSearchState),
  )

  return { searchState: withPeople(loadedSearchState, people), onFollowPress, unfollowDialog }
}
