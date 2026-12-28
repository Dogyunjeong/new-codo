import type { StepStory, StepStoryPage } from '@base/shared-types'
import type { HomeFeedId } from './homeFeeds'

export interface HomeFeedState {
  feedId: HomeFeedId
  /** Whether the first page is there */
  status: 'loading' | 'failed' | 'loaded'
  /** One for each journey, and none of the reader's own */
  stories: StepStory[]
  /** Null when there is nothing more to load */
  nextCursor: string | null
  isRefreshing: boolean
  /**
   * Only an idle next page loads by itself. A paused one reached the page limit without finding a
   * story, and waits for the reader as a failed one does.
   */
  nextPageStatus: 'idle' | 'loading' | 'paused' | 'failed'
}

export const createLoadingFeed = (feedId: HomeFeedId): HomeFeedState => ({
  feedId,
  status: 'loading',
  stories: [],
  nextCursor: null,
  isRefreshing: false,
  nextPageStatus: 'idle',
})

export const isFeedEmpty = ({ status, stories, nextCursor }: HomeFeedState): boolean =>
  status === 'loaded' && stories.length === 0 && nextCursor === null

/**
 * A page without stories that is not the last one reached the page limit. Loading by itself from
 * there would undo the limit, so the reader decides whether to go on.
 */
const getNextPageStatus = ({
  stories,
  nextCursor,
}: StepStoryPage): HomeFeedState['nextPageStatus'] => {
  if (stories.length === 0 && nextCursor) {
    return 'paused'
  }

  return 'idle'
}

export const withFirstPage = (feed: HomeFeedState, page: StepStoryPage): HomeFeedState => ({
  ...createLoadingFeed(feed.feedId),
  status: 'loaded',
  stories: page.stories,
  nextCursor: page.nextCursor,
  nextPageStatus: getNextPageStatus(page),
})

export const withNextPage = (feed: HomeFeedState, page: StepStoryPage): HomeFeedState => ({
  ...feed,
  stories: [...feed.stories, ...page.stories],
  nextCursor: page.nextCursor,
  nextPageStatus: getNextPageStatus(page),
})
