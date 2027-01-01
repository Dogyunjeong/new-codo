import { useCallback } from 'react'
import { journeyChangeChannel } from '../../services/journeyChanges'
import { useOnChange } from '../changes/useOnChange'
import { hasEarlierStepToShow, isFeedEmpty } from './homeFeedState'
import { stepChangeChannel, useStepChanges } from './stepChanges'
import { useHomeFeedPages } from './useHomeFeedPages'
import { useScreenReturn } from './useScreenReturn'

/** The selected feed of Home, kept up to date with what changes on other screens. */
export const useHomeFeed = () => {
  const { feed, selectFeed, reloadFeed, refreshFeed, loadNextPage, applyStepChange } =
    useHomeFeedPages()

  useStepChanges(applyStepChange)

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
