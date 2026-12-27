import {
  ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP,
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type JourneyActivity,
  type JourneySummary,
} from '@base/shared-types'
import { ApiClientManager } from '../../services/api/ApiClientManager'

export interface MyJourney extends JourneySummary {
  /** Null while the journey has no steps. */
  lastStepAt: Date | null
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

const getJourneyActivity = (lastStepAt: Date | null): JourneyActivity => {
  if (!lastStepAt) {
    return 'ongoing'
  }

  const daysSinceLastStep = (Date.now() - lastStepAt.getTime()) / DAY_IN_MS

  if (daysSinceLastStep < ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP) {
    return 'active'
  }

  return 'ongoing'
}

const toMyJourney = (journey: Journey): MyJourney => {
  const lastStepAt = journey.lastStepAt ?? null

  return {
    id: journey.id,
    userId: journey.userId,
    title: journey.title,
    description: journey.description ?? '',
    category: journey.category ?? DEFAULT_JOURNEY_CATEGORY,
    color: journey.color,
    coverImageUrl: journey.coverImageUrl,
    stepsCount: journey.stepsCount ?? 0,
    isPrivate: journey.isPrivate,
    activity: getJourneyActivity(lastStepAt),
    lastStepAt,
    createdAt: journey.createdAt,
  }
}

/** The newest step first, then the journeys without steps, newest first. */
const compareByNewestStep = (journey: MyJourney, otherJourney: MyJourney): number => {
  if (journey.lastStepAt && otherJourney.lastStepAt) {
    return otherJourney.lastStepAt.getTime() - journey.lastStepAt.getTime()
  }

  if (journey.lastStepAt) {
    return -1
  }

  if (otherJourney.lastStepAt) {
    return 1
  }

  return otherJourney.createdAt.getTime() - journey.createdAt.getTime()
}

/**
 * Throws when the server can't be reached. Offline, Firestore answers a list
 * query with an empty list, but throws for a single document. So an empty list
 * counts only once the user's own document could be read.
 */
export const loadMyJourneys = async (userId: string): Promise<MyJourney[]> => {
  const { profileController } = ApiClientManager.getInstance()
  const journeys = await profileController.getUserJourneys(userId)

  if (journeys.length === 0) {
    await profileController.getProfile(userId)
  }

  return journeys.map(toMyJourney).sort(compareByNewestStep)
}
