import type { CategoryFilter, ListedContent } from '../../components/discover/discoverTypes'
import { loadJourneysAndSteps } from './loadJourneysAndSteps'
import { loadJourneysWithOwners } from './loadJourneysWithOwners'
import { loadFollowedUserIds, loadPeopleToFollow } from './loadPeopleToFollow'

export interface DiscoverContent extends ListedContent {
  /** Null when there are no more steps to load */
  nextStepsCursor: string | null
}

/** Everything Discover shows for one category, without the signed-in person's own content. */
export const loadDiscoverContent = async (
  category: CategoryFilter,
  currentUserId: string,
): Promise<DiscoverContent> => {
  const followReadAt = Date.now()
  const [{ journeys, steps, nextStepsCursor }, followedUserIds] = await Promise.all([
    loadJourneysAndSteps(category, currentUserId),
    loadFollowedUserIds(currentUserId),
  ])
  const journeysToExplore = await loadJourneysWithOwners(
    journeys.filter((journey) => !journey.isPrivate && journey.userId !== currentUserId),
  )
  const people = await loadPeopleToFollow(
    [...journeysToExplore.map(({ owner }) => owner), ...steps.map((step) => step.author)],
    currentUserId,
    followedUserIds,
    followReadAt,
  )

  return { journeys: journeysToExplore, people, steps, nextStepsCursor }
}
