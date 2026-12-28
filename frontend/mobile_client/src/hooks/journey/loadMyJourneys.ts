import type { JourneySummary } from '@base/shared-types'
import { ProfileService } from '../../services/ProfileService'
import { requireServerConnection } from './requireServerConnection'

/** The newest step first, then the journeys without steps, newest first. */
const compareByNewestStep = (journey: JourneySummary, otherJourney: JourneySummary): number => {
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

/** With the user's private steps counted. Throws when the server can't be reached. */
export const loadMyJourneys = async (userId: string): Promise<JourneySummary[]> => {
  const [journeys] = await Promise.all([
    ProfileService.getInstance().getJourneySummaries(userId),
    requireServerConnection('users', userId),
  ])

  return [...journeys].sort(compareByNewestStep)
}
