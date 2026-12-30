import { useCallback, useEffect, useState } from 'react'
import type { ListedContent } from '../../components/discover/discoverTypes'
import { useAuth } from '../../contexts/AuthContext'
import { loadSearchResults } from './loadSearchResults'

const TYPING_PAUSE_MS = 300

/** Each search is a new object, so searching the same text again counts as a new one. */
interface SearchRequest {
  searchText: string
}

interface SearchAnswer {
  request: SearchRequest
  /** Null when the search failed */
  results: ListedContent | null
}

export type SearchState =
  | { status: 'start' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; results: ListedContent }

const getSearchState = (
  searchText: string,
  request: SearchRequest,
  answer: SearchAnswer | undefined,
): SearchState => {
  if (!searchText) {
    return { status: 'start' }
  }

  if (request.searchText !== searchText || answer?.request !== request) {
    return { status: 'loading' }
  }

  if (!answer.results) {
    return { status: 'error' }
  }

  return { status: 'loaded', results: answer.results }
}

/** Searches once typing pauses. Only the answer to the current text is ever shown. */
export const useSearchResults = (searchText: string) => {
  const { user } = useAuth()
  const currentUserId = user?.userId
  const [request, setRequest] = useState<SearchRequest>({ searchText: '' })
  const [answer, setAnswer] = useState<SearchAnswer>()
  const searchState = getSearchState(searchText, request, answer)

  const requestSearch = useCallback(
    () =>
      setRequest((previousRequest) => {
        // Already searched with the keyboard's Search key.
        if (previousRequest.searchText === searchText) {
          return previousRequest
        }

        return { searchText }
      }),
    [searchText],
  )

  const retrySearch = useCallback(() => setRequest({ searchText }), [searchText])

  useEffect(() => {
    const typingPause = setTimeout(requestSearch, TYPING_PAUSE_MS)

    return () => clearTimeout(typingPause)
  }, [requestSearch])

  useEffect(() => {
    if (!request.searchText || !currentUserId) {
      return
    }

    let isLatestRequest = true

    const answerRequest = (results: ListedContent | null) => {
      if (isLatestRequest) {
        setAnswer({ request, results })
      }
    }

    loadSearchResults(request.searchText, currentUserId).then(answerRequest, () =>
      answerRequest(null),
    )

    return () => {
      isLatestRequest = false
    }
  }, [currentUserId, request])

  return {
    searchState,
    /** Skips the wait for a typing pause, and tries again after an error. */
    searchNow: searchState.status === 'error' ? retrySearch : requestSearch,
    retrySearch,
  }
}
