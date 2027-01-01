import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useLoadTracker } from '../loading/useLoadTracker'
import { HomeFeedId, loadNewStories } from './homeFeeds'
import {
  createLoadingFeed,
  HomeFeedState,
  isNextPageNeeded,
  withFirstPage,
  withNextPage,
} from './homeFeedState'
import { createStepChangeRecord } from './stepChangeRecord'
import type { StepChange } from './stepChanges'
import { applyStoryChangeToAll } from './storyChanges'

interface HomeFeedPages {
  feed: HomeFeedState
  selectFeed: (feedId: HomeFeedId) => void
  /** Starts over with the skeletons, after the first page failed. */
  reloadFeed: () => void
  /** Keeps the stories on screen until the new ones are there. */
  refreshFeed: () => void
  loadNextPage: () => void
  /** Shows a change in the stories on screen, and in the pages that are on their way. */
  applyStepChange: (change: StepChange) => void
}

/** The stories of the selected feed. Loads once when Home opens. */
export const useHomeFeedPages = (): HomeFeedPages => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [feed, setFeed] = useState(() => createLoadingFeed('for-you'))
  // Every first page is a new load. An answer to an earlier one is from another
  // feed or is out of date, so it is dropped.
  const loadTracker = useLoadTracker()
  // The list and the effect below can both ask for the next page before the state says it loads.
  const isNextPageOnItsWay = useRef<() => boolean>(() => false)
  const [stepChangeRecord] = useState(createStepChangeRecord)

  const loadFirstPage = useCallback(
    async (feedId: HomeFeedId, onFailed: () => void) => {
      const isLatestLoad = loadTracker.startLoad()

      try {
        const page = await loadNewStories({
          feedId,
          shownStories: [],
          stepChangeRecord,
          isLatestLoad,
        })

        if (isLatestLoad()) {
          setFeed((currentFeed) => withFirstPage(currentFeed, page))
        }
      } catch {
        if (isLatestLoad()) {
          onFailed()
        }
      }
    },
    [loadTracker, stepChangeRecord],
  )

  const selectFeed = useCallback(
    (feedId: HomeFeedId) => {
      setFeed(createLoadingFeed(feedId))
      loadFirstPage(feedId, () => setFeed((currentFeed) => ({ ...currentFeed, status: 'failed' })))
    },
    [loadFirstPage],
  )

  const reloadFeed = useCallback(() => selectFeed(feed.feedId), [feed.feedId, selectFeed])

  const refreshFeed = useCallback(() => {
    if (feed.status !== 'loaded') {
      reloadFeed()
      return
    }

    // This load replaces a next page that is still on its way.
    setFeed((currentFeed) => ({ ...currentFeed, isRefreshing: true, nextPageStatus: 'idle' }))
    loadFirstPage(feed.feedId, () => {
      setFeed((currentFeed) => ({ ...currentFeed, isRefreshing: false }))
      showToast({ message: t('home.refreshFailed'), variant: 'error' })
    })
  }, [feed.feedId, feed.status, loadFirstPage, reloadFeed, showToast, t])

  const loadNextPage = useCallback(async () => {
    const { feedId, stories, nextCursor, isRefreshing } = feed

    if (!nextCursor || isRefreshing || isNextPageOnItsWay.current()) {
      return
    }

    const isLatestLoad = loadTracker.continueLatestLoad()
    isNextPageOnItsWay.current = isLatestLoad
    setFeed((currentFeed) => ({ ...currentFeed, nextPageStatus: 'loading' }))

    try {
      const page = await loadNewStories({
        feedId,
        shownStories: stories,
        cursor: nextCursor,
        stepChangeRecord,
        isLatestLoad,
      })

      if (isLatestLoad()) {
        setFeed((currentFeed) => withNextPage(currentFeed, page))
      }
    } catch {
      if (isLatestLoad()) {
        setFeed((currentFeed) => ({ ...currentFeed, nextPageStatus: 'failed' }))
      }
    } finally {
      // A newer next page may be on its way already, when a new first page outdated this one.
      if (isNextPageOnItsWay.current === isLatestLoad) {
        isNextPageOnItsWay.current = () => false
      }
    }
  }, [feed, loadTracker, stepChangeRecord])

  useEffect(() => selectFeed('for-you'), [selectFeed])

  // Also after a block or a delete took stories away. It does not go on after a load that found
  // nothing new, because the next page is not idle then.
  useEffect(() => {
    if (isNextPageNeeded(feed)) {
      loadNextPage()
    }
  }, [feed, loadNextPage])

  const applyStepChange = useCallback(
    (change: StepChange) => {
      stepChangeRecord.addChange(change)
      setFeed((currentFeed) => ({
        ...currentFeed,
        stories: applyStoryChangeToAll(currentFeed.stories, change),
      }))
    },
    [stepChangeRecord],
  )

  return { feed, selectFeed, reloadFeed, refreshFeed, loadNextPage, applyStepChange }
}
