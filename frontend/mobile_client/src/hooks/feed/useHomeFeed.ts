import type { StepPage } from '@base/shared-types'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { fetchHomeFeedPage, HomeFeedId } from './homeFeeds'
import {
  applyStepChange,
  createLoadingFeed,
  HomeFeedState,
  isFeedEmpty,
  withFirstPage,
  withNextPage,
} from './homeFeedState'
import { StepChange, useStepChanges } from './stepChanges'
import { useScreenReturn } from './useScreenReturn'

interface HomeFeed {
  feed: HomeFeedState
  selectFeed: (feedId: HomeFeedId) => void
  /** Starts over with the skeletons, after the first page failed. */
  reloadFeed: () => void
  /** Keeps the steps on screen until the new ones are there. */
  refreshFeed: () => void
  loadNextPage: () => void
}

/** The steps of the selected feed. Loads once when Home opens. */
export const useHomeFeed = (): HomeFeed => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const [feed, setFeed] = useState(() => createLoadingFeed('for-you'))
  // Goes up with every first page. An answer to an earlier load is from another
  // feed or is out of date, so it is dropped.
  const latestLoadNumber = useRef(0)
  // Deletes and blocks since Home opened
  const removals = useRef<StepChange[]>([])

  const fetchPage = useCallback(async (feedId: HomeFeedId, cursor?: string): Promise<StepPage> => {
    const earlierRemovalsCount = removals.current.length
    const page = await fetchHomeFeedPage(feedId, cursor)
    // The page was requested before these, so it can still contain what they took away.
    const removalsDuringLoad = removals.current.slice(earlierRemovalsCount)

    return { ...page, steps: removalsDuringLoad.reduce(applyStepChange, page.steps) }
  }, [])

  const loadFirstPage = useCallback(
    async (feedId: HomeFeedId, onFailed: () => void) => {
      latestLoadNumber.current += 1
      const loadNumber = latestLoadNumber.current

      try {
        const page = await fetchPage(feedId)

        if (loadNumber === latestLoadNumber.current) {
          setFeed((currentFeed) => withFirstPage(currentFeed, page))
        }
      } catch {
        if (loadNumber === latestLoadNumber.current) {
          onFailed()
        }
      }
    },
    [fetchPage],
  )

  const selectFeed = useCallback(
    (feedId: HomeFeedId) => {
      setFeed(createLoadingFeed(feedId))
      loadFirstPage(feedId, () =>
        setFeed((currentFeed) => ({ ...currentFeed, status: 'failed' })),
      )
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
    const { feedId, nextCursor, isRefreshing, nextPageStatus } = feed

    if (!nextCursor || isRefreshing || nextPageStatus === 'loading') {
      return
    }

    const loadNumber = latestLoadNumber.current
    setFeed((currentFeed) => ({ ...currentFeed, nextPageStatus: 'loading' }))

    try {
      const page = await fetchPage(feedId, nextCursor)

      if (loadNumber === latestLoadNumber.current) {
        setFeed((currentFeed) => withNextPage(currentFeed, page))
      }
    } catch {
      if (loadNumber === latestLoadNumber.current) {
        setFeed((currentFeed) => ({ ...currentFeed, nextPageStatus: 'failed' }))
      }
    }
  }, [feed, fetchPage])

  useEffect(() => selectFeed('for-you'), [selectFeed])

  // Without this, removing every loaded step would look like an empty feed.
  const isNextPageNeeded = feed.steps.length === 0 && feed.nextPageStatus === 'idle'

  useEffect(() => {
    if (isNextPageNeeded) {
      loadNextPage()
    }
  }, [isNextPageNeeded, loadNextPage])

  const handleStepChange = useCallback((change: StepChange) => {
    if (change.type !== 'updated') {
      removals.current = [...removals.current, change]
    }

    setFeed((currentFeed) => ({
      ...currentFeed,
      steps: applyStepChange(currentFeed.steps, change),
    }))
  }, [])

  useStepChanges(handleStepChange)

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
