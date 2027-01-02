import type { StepPage } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'
import type { MoreStepsStatus } from '../discover/useCategorySteps'
import { useLoadTracker } from '../loading/useLoadTracker'
import { LoadStepPage, loadStepsAfter } from './stepFeedPages'

export type StepFeedState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; page: StepPage; moreStepsStatus: MoreStepsStatus }

interface StepFeed {
  /** The list this state belongs to */
  loadPage: LoadStepPage
  state: StepFeedState
}

interface UseStepFeedOptions {
  /** Must be stable. Another function means another list, which starts over. */
  loadPage: LoadStepPage
  /** Must be stable. Called when a pull to refresh fails. */
  onRefreshFailed: () => void
}

const LOADING: StepFeedState = { status: 'loading' }

export const useStepFeed = ({ loadPage, onRefreshFailed }: UseStepFeedOptions) => {
  const [stepFeed, setStepFeed] = useState<StepFeed>({ loadPage, state: LOADING })
  const [isRefreshing, setIsRefreshing] = useState(false)
  const loadTracker = useLoadTracker()
  // Right after the list changed, the state still holds the earlier one.
  const isCurrentList = stepFeed.loadPage === loadPage
  const state = isCurrentList ? stepFeed.state : LOADING

  /** Keeps the steps on the screen until the new ones are there, also when loading fails. */
  const reload = useCallback(async () => {
    const isLatestLoad = loadTracker.startLoad()

    try {
      const page = await loadStepsAfter(loadPage, [])

      if (!isLatestLoad()) {
        return 'outdated'
      }

      setStepFeed({ loadPage, state: { status: 'loaded', page, moreStepsStatus: 'idle' } })
      return 'loaded'
    } catch {
      if (!isLatestLoad()) {
        return 'outdated'
      }

      setStepFeed((previousFeed) => {
        if (previousFeed.loadPage === loadPage && previousFeed.state.status === 'loaded') {
          return previousFeed
        }

        return { loadPage, state: { status: 'failed' } }
      })
      return 'failed'
    }
  }, [loadPage, loadTracker])

  const loadFromStart = useCallback(() => {
    setIsRefreshing(false)
    setStepFeed({ loadPage, state: LOADING })
    void reload()
  }, [loadPage, reload])

  const refresh = useCallback(async () => {
    setIsRefreshing(true)
    const result = await reload()

    // A newer load took over, or the screen is gone.
    if (result === 'outdated') {
      return
    }

    setIsRefreshing(false)

    if (result === 'failed') {
      onRefreshFailed()
    }
  }, [onRefreshFailed, reload])

  useEffect(() => {
    loadFromStart()

    return loadTracker.outdateLoads
  }, [loadFromStart, loadTracker])

  const loadNextPage = async () => {
    if (state.status !== 'loaded' || state.moreStepsStatus === 'loading') {
      return
    }

    const { page } = state

    if (!page.nextCursor) {
      return
    }

    /** Ignores an answer that arrives after the list was refreshed or replaced. */
    const saveAnswer = (answer: StepFeedState) =>
      setStepFeed((previousFeed) => {
        if (previousFeed.state.status !== 'loaded' || previousFeed.state.page !== page) {
          return previousFeed
        }

        return { loadPage, state: answer }
      })

    saveAnswer({ status: 'loaded', page, moreStepsStatus: 'loading' })

    try {
      const longerPage = await loadStepsAfter(loadPage, page.steps, page.nextCursor)

      saveAnswer({ status: 'loaded', page: longerPage, moreStepsStatus: 'idle' })
    } catch {
      saveAnswer({ status: 'loaded', page, moreStepsStatus: 'failed' })
    }
  }

  const loadMoreAtListEnd = () => {
    // After a failure the person decides when to try again.
    if (state.status === 'loaded' && state.moreStepsStatus !== 'failed') {
      void loadNextPage()
    }
  }

  return {
    state,
    isRefreshing: isCurrentList && isRefreshing,
    refresh,
    retry: loadFromStart,
    loadMoreAtListEnd,
    retryLoadingMore: loadNextPage,
  }
}
