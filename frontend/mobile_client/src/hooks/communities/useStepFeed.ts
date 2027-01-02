import type { StepPage } from '@base/shared-types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useBlockedUserIds } from '../discover/useBlockedUserIds'
import { createStepChangeRecord } from '../feed/stepChangeRecord'
import { StepChange, useStepChanges } from '../feed/stepChanges'
import { useLoadTracker } from '../loading/useLoadTracker'
import { loadNewSteps, LoadStepPage } from './stepFeedPages'
import {
  changeListOf,
  createLoadedFeed,
  getStepFeedView,
  isNextPageNeeded,
  LoadedStepFeed,
  StepFeedState,
  withNextPage,
  withStepChange,
} from './stepFeedState'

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
  const [stepChangeRecord] = useState(createStepChangeRecord)
  // The list and the effect below can both ask for the next page before the state says it loads.
  const listWithPageOnItsWay = useRef<StepPage | null>(null)
  const blockedUserIds = useBlockedUserIds()
  // Right after the list changed, the state still holds the earlier one.
  const isCurrentList = stepFeed.loadPage === loadPage
  const state = isCurrentList ? stepFeed.state : LOADING
  const view = useMemo(() => getStepFeedView(state, blockedUserIds), [blockedUserIds, state])

  /** Keeps the steps on the screen until the new ones are there, also when loading fails. */
  const reload = useCallback(async () => {
    const isLatestLoad = loadTracker.startLoad()

    try {
      const firstPage = await loadNewSteps({ loadPage, listedSteps: [], stepChangeRecord })

      if (!isLatestLoad()) {
        return 'outdated'
      }

      setStepFeed({ loadPage, state: createLoadedFeed(firstPage) })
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
  }, [loadPage, loadTracker, stepChangeRecord])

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

  const loadNextPage = useCallback(async () => {
    if (state.status !== 'loaded' || !state.nextCursor) {
      return
    }

    const { firstPage, steps: listedSteps, nextCursor } = state

    if (listWithPageOnItsWay.current === firstPage) {
      return
    }

    /** Ignores an answer that arrives after the list was refreshed or replaced. */
    const changeThisList = (change: (feed: LoadedStepFeed) => LoadedStepFeed) =>
      setStepFeed((previousFeed) => ({
        ...previousFeed,
        state: changeListOf(previousFeed.state, firstPage, change),
      }))

    listWithPageOnItsWay.current = firstPage
    changeThisList((feed) => ({ ...feed, moreStepsStatus: 'loading' }))

    try {
      const nextPage = await loadNewSteps({
        loadPage,
        listedSteps,
        cursor: nextCursor,
        stepChangeRecord,
      })

      changeThisList((feed) => withNextPage(feed, nextPage))
    } catch {
      changeThisList((feed) => ({ ...feed, moreStepsStatus: 'failed' }))
    } finally {
      // The list that replaced this one may be loading its own next page already.
      if (listWithPageOnItsWay.current === firstPage) {
        listWithPageOnItsWay.current = null
      }
    }
  }, [loadPage, state, stepChangeRecord])

  // A list with every step hidden cannot be scrolled, so it goes on by itself.
  useEffect(() => {
    if (isNextPageNeeded(state, view)) {
      void loadNextPage()
    }
  }, [loadNextPage, state, view])

  const showStepChange = useCallback(
    (change: StepChange) => {
      stepChangeRecord.addChange(change)
      setStepFeed((previousFeed) => ({
        ...previousFeed,
        state: withStepChange(previousFeed.state, change),
      }))
    },
    [stepChangeRecord],
  )

  useStepChanges(showStepChange)

  const loadMoreAtListEnd = () => {
    // After a failure the person decides when to try again.
    if (state.status === 'loaded' && state.moreStepsStatus !== 'failed') {
      void loadNextPage()
    }
  }

  return {
    ...view,
    moreStepsStatus: state.status === 'loaded' ? state.moreStepsStatus : 'idle',
    isRefreshing: isCurrentList && isRefreshing,
    refresh,
    retry: loadFromStart,
    loadMoreAtListEnd,
    retryLoadingMore: loadNextPage,
  }
}
