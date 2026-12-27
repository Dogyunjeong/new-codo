import { JOURNEY_CATEGORIES, type JourneyCategory, type StepPage } from '@base/shared-types'
import { FeedService } from '../../services/FeedService'

/** Also the last part of each tab's testID */
export type HomeFeedId = 'for-you' | 'following' | JourneyCategory

export const HOME_FEED_IDS: readonly HomeFeedId[] = ['for-you', 'following', ...JOURNEY_CATEGORIES]

export const fetchHomeFeedPage = (feedId: HomeFeedId, cursor?: string): Promise<StepPage> => {
  const feedService = FeedService.getInstance()

  switch (feedId) {
    case 'for-you':
      return feedService.getForYouFeed(cursor)
    case 'following':
      return feedService.getFollowingFeed(cursor)
    default:
      return feedService.getCategoryFeed(feedId, cursor)
  }
}
