import type { JourneyCategory, JourneySummary, StepDetails } from '@base/shared-types'
import type { CategoryFilter } from '../../components/discover/discoverTypes'
import { FeedService } from '../../services/FeedService'
import { ProfileService } from '../../services/ProfileService'
import { loadStepsOfOthers } from './loadStepsOfOthers'

interface JourneysAndSteps {
  journeys: JourneySummary[]
  steps: StepDetails[]
  nextStepsCursor: string | null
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

/** The steps of others in one category, or the popular ones in all, and the journeys around them. */
export const loadJourneysAndSteps = (
  category: CategoryFilter,
  currentUserId: string,
): Promise<JourneysAndSteps> => {
  if (category === 'all') {
    return loadFromAllCategories(currentUserId)
  }

  return loadFromCategory(category, currentUserId)
}
