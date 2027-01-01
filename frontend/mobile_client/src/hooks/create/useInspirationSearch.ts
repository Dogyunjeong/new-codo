import { useState } from 'react'
import { FeedService } from '../../services/FeedService'
import { PostService } from '../../services/PostService'
import { StepRequestState, useStepRequest } from './useStepRequest'

const SEARCH_DELAY_MS = 300

const loadSavedSteps = () => PostService.getInstance().getSavedSteps()

const searchSteps = async (searchText: string) => {
  const { steps } = await FeedService.getInstance().search(searchText)
  return steps
}

interface InspirationSearchState extends StepRequestState {
  searchText: string
  setSearchText: (searchText: string) => void
  /** Whether `steps` are search results. Otherwise they are the saved steps. */
  isSearching: boolean
}

/** The steps to pick an inspiration from: the saved ones, or search results once there is a search text. */
export const useInspirationSearch = (): InspirationSearchState => {
  const [searchText, setSearchText] = useState('')
  const trimmedSearchText = searchText.trim()
  const isSearching = trimmedSearchText !== ''

  // Saved steps stay loaded during a search, so clearing the field shows them at once.
  const savedSteps = useStepRequest({ requestText: '', loadSteps: loadSavedSteps })
  const searchResults = useStepRequest({
    requestText: isSearching ? trimmedSearchText : null,
    loadSteps: searchSteps,
    delayMs: SEARCH_DELAY_MS,
  })
  const shownSteps = isSearching ? searchResults : savedSteps

  return { ...shownSteps, searchText, setSearchText, isSearching }
}
