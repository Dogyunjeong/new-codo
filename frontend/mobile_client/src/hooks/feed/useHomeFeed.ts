import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { journeyChangeChannel } from '../../services/journeyChanges'
import { useOnChange } from '../changes/useOnChange'
import { useLoadTracker } from '../loading/useLoadTracker'
import { HomeFeedId, loadNewStories } from './homeFeeds'
import {
  createLoadingFeed,
  hasEarlierStepToShow,
  HomeFeedState,
  isFeedEmpty,
  isNextPageNeeded,
  withFirstPage,
  withNextPage,
} from './homeFeedState'
import { createStepChangeRecord } from './stepChangeRecord'
import { StepChange, stepChangeChannel, useStepChanges } from './stepChanges'
import { applyStoryChangeToAll } from './storyChanges'
import { useScreenReturn } from './useScreenReturn'

interface HomeFeed {
  feed: HomeFeedState
  selectFeed: (feedId: HomeFeedId) => void
  /** Starts over with the skeletons, after the first page failed. */
  reloadFeed: () => void
  /** Keeps the stories on screen until the new ones are there. */
  refreshFeed: () => void
  loadNextPage: () => void
}

/** The stories of the selected feed. Loads once when Home opens. */
export const useHomeFeed = (): HomeFeed => {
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
      showToast({ message: t('feed.toasts.refreshFailed'), variant: 'error' })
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

  const handleStepChange = useCallback(
    (change: StepChange) => {
      stepChangeRecord.addChange(change)
      setFeed((currentFeed) => ({
        ...currentFeed,
        stories: applyStoryChangeToAll(currentFeed.stories, change),
      }))
    },
    [stepChangeRecord],
  )

  useStepChanges(handleStepChange)

  // The card of the deleted step stood for its whole journey, which goes on with the step before.
  useOnChange(stepChangeChannel, (change) => {
    if (change.type === 'deleted' && hasEarlierStepToShow(feed.stories, change.stepId)) {
      refreshFeed()
    }
  })

  // Its title, category or privacy may be different now, or its steps are gone.
  useOnChange(journeyChangeChannel, (journeyId) => {
    if (feed.stories.some((story) => story.journey?.journeyId === journeyId)) {
      refreshFeed()
    }
  })

  // The empty Following feed sends people away to find someone to follow.
  const isFollowingEmpty = feed.feedId === 'following' && isFeedEmpty(feed)

  const handleScreenReturn = useCallback(() => {
    if (isFollowingEmpty) {
      reloadFeed()
    }
  }, [isFollowingEmpty, reloadFeed])

  useScreenReturn(handleScreenReturn)

  return { feed, selectFeed, reloadFeed, refreshFeed, loadNextPage }
}
