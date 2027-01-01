import { JOURNEY_CATEGORIES } from '@base/shared-types'
import type { JourneyCategory, StepStory, StepStoryPage } from '@base/shared-types'
import { FeedService } from '../../services/FeedService'
import type { StepChangeRecord } from './stepChangeRecord'
import { applyStoryChangeToAll } from './storyChanges'

/** Also the last part of each tab's testID */
export type HomeFeedId = 'for-you' | 'following' | JourneyCategory

export const HOME_FEED_IDS: readonly HomeFeedId[] = [
  'for-you',
  'following',
  ...JOURNEY_CATEGORIES,
]

/** Someone who has seen everything would otherwise request the whole feed in a row. */
export const MAX_PAGES_PER_LOAD = 5

interface HomeFeedPageRequest {
  feedId: HomeFeedId
  /** The stories already on screen. Their journeys are left out. */
  shownStories: StepStory[]
  cursor?: string
  /** Its changes are applied to pages that were requested before them. */
  stepChangeRecord: StepChangeRecord
  /** An outdated load requests no more pages. */
  isLatestLoad: () => boolean
}

const fetchStoryPage = (feedId: HomeFeedId, cursor?: string): Promise<StepStoryPage> => {
  const feedService = FeedService.getInstance()

  switch (feedId) {
    case 'for-you':
      return feedService.getForYouStories(cursor)
    case 'following':
      return feedService.getFollowingStories(cursor)
    default:
      return feedService.getCategoryStories(feedId, cursor)
  }
}

/** A journey has one story in the feed. A step without a journey stands on its own. */
const getStoryKey = (story: StepStory): string => story.journey?.journeyId ?? story.id

export const getNewStories = (
  stories: StepStory[],
  shownStories: StepStory[],
): StepStory[] => {
  const shownStoryKeys = new Set(shownStories.map(getStoryKey))
  const storyKeys = stories.map(getStoryKey)

  return stories.filter(
    (story, index) =>
      !shownStoryKeys.has(storyKeys[index]) &&
      storyKeys.indexOf(storyKeys[index]) === index,
  )
}

const loadWithinPageLimit = async (
  request: HomeFeedPageRequest,
  remainingPagesCount: number,
): Promise<StepStoryPage> => {
  const { feedId, shownStories, cursor, stepChangeRecord, isLatestLoad } = request
  const getChangesDuringLoad = stepChangeRecord.trackChanges()
  const { stories, nextCursor } = await fetchStoryPage(feedId, cursor)
  const currentStories = getChangesDuringLoad().reduce(applyStoryChangeToAll, stories)
  const newStories = getNewStories(currentStories, shownStories)
  const canLoadAnotherPage = remainingPagesCount > 1 && isLatestLoad()

  if (newStories.length === 0 && nextCursor && canLoadAnotherPage) {
    return loadWithinPageLimit({ ...request, cursor: nextCursor }, remainingPagesCount - 1)
  }

  return { stories: newStories, nextCursor }
}

/**
 * Goes on to the next page when a page holds nothing new. At the page limit it
 * gives no stories, and the cursor to go on from.
 */
export const loadNewStories = (request: HomeFeedPageRequest): Promise<StepStoryPage> =>
  loadWithinPageLimit(request, MAX_PAGES_PER_LOAD)
