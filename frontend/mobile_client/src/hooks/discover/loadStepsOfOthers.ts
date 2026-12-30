import type { JourneyCategory, StepPage } from '@base/shared-types'
import { FeedService } from '../../services/FeedService'

/** Goes on to the next page when a page holds only the signed-in person's own steps. */
export const loadStepsOfOthers = async (
  category: JourneyCategory,
  currentUserId: string,
  cursor?: string,
): Promise<StepPage> => {
  const { steps, nextCursor } = await FeedService.getInstance().getCategoryFeed(category, cursor)
  const stepsOfOthers = steps.filter((step) => step.author.userId !== currentUserId)

  if (stepsOfOthers.length === 0 && nextCursor) {
    return loadStepsOfOthers(category, currentUserId, nextCursor)
  }

  return { steps: stepsOfOthers, nextCursor }
}
