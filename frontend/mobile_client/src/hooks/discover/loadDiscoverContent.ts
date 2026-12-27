import type {
  AuthorDetails,
  JourneyCategory,
  JourneySummary,
  StepDetails,
  StepPage,
} from '@base/shared-types'
import type {
  CategoryFilter,
  JourneyWithOwner,
  PersonListItem,
} from '../../components/discover/discoverTypes'
import { FeedService } from '../../services/FeedService'
import { ProfileService } from '../../services/ProfileService'
import { loadJourneysWithOwners } from './loadJourneysWithOwners'
import { loadUnfollowedPersonListItems } from './loadPersonListItems'

export interface DiscoverContent {
  journeys: JourneyWithOwner[]
  people: PersonListItem[]
  steps: StepDetails[]
  /** Null when there are no more steps to load */
  nextStepsCursor: string | null
}

interface JourneysAndSteps {
  journeys: JourneySummary[]
  steps: StepDetails[]
  nextStepsCursor: string | null
}

const MAX_PEOPLE_TO_FOLLOW = 10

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

const loadFromAllCategories = async (currentUserId: string): Promise<JourneysAndSteps> => {
  const { journeys, popularSteps } = await FeedService.getInstance().getExplore()

  return {
    journeys,
    steps: popularSteps.filter((step) => step.author.userId !== currentUserId),
    nextStepsCursor: null,
  }
}

/** The journeys these steps belong to, except the ones in `knownJourneys`. */
const loadJourneysOfSteps = async (
  steps: StepDetails[],
  knownJourneys: JourneySummary[],
): Promise<JourneySummary[]> => {
  const knownJourneyIds = new Set(knownJourneys.map((journey) => journey.id))
  const stepJourneyIds = steps.flatMap((step) => step.journey?.journeyId ?? [])
  const missingJourneyIds = [...new Set(stepJourneyIds)].filter(
    (journeyId) => !knownJourneyIds.has(journeyId),
  )
  const journeys = await Promise.all(
    missingJourneyIds.map((journeyId) => ProfileService.getInstance().getJourneySummary(journeyId)),
  )

  return journeys.filter((journey): journey is JourneySummary => journey !== null)
}

const loadFromCategory = async (
  category: JourneyCategory,
  currentUserId: string,
): Promise<JourneysAndSteps> => {
  const [explore, { steps, nextCursor }] = await Promise.all([
    FeedService.getInstance().getExplore(),
    loadStepsOfOthers(category, currentUserId),
  ])
  const exploreJourneys = explore.journeys.filter((journey) => journey.category === category)
  const journeysOfSteps = await loadJourneysOfSteps(steps, exploreJourneys)

  return {
    journeys: [...exploreJourneys, ...journeysOfSteps],
    steps,
    nextStepsCursor: nextCursor,
  }
}

const loadJourneysAndSteps = (
  category: CategoryFilter,
  currentUserId: string,
): Promise<JourneysAndSteps> => {
  if (category === 'all') {
    return loadFromAllCategories(currentUserId)
  }

  return loadFromCategory(category, currentUserId)
}

const loadFollowedUserIds = async (currentUserId: string): Promise<Set<string>> => {
  const followedUsers = await ProfileService.getInstance().getFollowing(currentUserId)

  return new Set(followedUsers.map((followedUser) => followedUser.userId))
}

/** The owners and authors, each once, without the signed-in person and the people they follow. */
const loadPeopleToFollow = async (
  ownersAndAuthors: AuthorDetails[],
  currentUserId: string,
  followedUserIds: Set<string>,
  followReadAt: number,
): Promise<PersonListItem[]> => {
  const uniquePeople = [
    ...new Map(ownersAndAuthors.map((person) => [person.userId, person])).values(),
  ]
  const peopleToFollow = uniquePeople.filter(
    ({ userId, username }) =>
      // Steps outlive a deleted account, whose author then has no username.
      username !== '' && userId !== currentUserId && !followedUserIds.has(userId),
  )

  return loadUnfollowedPersonListItems(peopleToFollow.slice(0, MAX_PEOPLE_TO_FOLLOW), followReadAt)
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
