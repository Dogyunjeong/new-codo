import {
  ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP,
  DEFAULT_JOURNEY_CATEGORY,
  type Journey,
  type JourneyActivity,
  type JourneySummary,
} from '@base/shared-types'
import { ApiClientManager } from '../../services/api/ApiClientManager'
import { requireServerConnection } from './requireServerConnection'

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
    // Journeys from before this field existed count as private, as in firestore.rules.
    isPrivate: journey.isPrivate !== false,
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

/** Throws when the server can't be reached. */
export const loadMyJourneys = async (userId: string): Promise<MyJourney[]> => {
  const [journeys] = await Promise.all([
    ApiClientManager.getInstance().profileController.getUserJourneys(userId),
    requireServerConnection('users', userId),
  ])

  return journeys.map(toMyJourney).sort(compareByNewestStep)
}
