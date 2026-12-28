import type { JourneySummary, StepStory } from '@base/shared-types'
import { PostService } from '../../services/PostService'
import { loadMyJourneys } from '../journey/loadMyJourneys'

/** Where the reader's own line ends, which Home shows above the feed. */
export type OwnLine =
  | { type: 'lastStep'; lastStep: StepStory }
  | { type: 'journeyWithoutSteps'; journey: JourneySummary }
  | { type: 'noJourney' }

export const loadOwnLine = async (currentUserId: string): Promise<OwnLine> => {
  const lastStep = await PostService.getInstance().getOwnLastStep()

  if (lastStep) {
    return { type: 'lastStep', lastStep }
  }

  const [newestJourney] = await loadMyJourneys(currentUserId)

  if (newestJourney) {
    return { type: 'journeyWithoutSteps', journey: newestJourney }
  }

  return { type: 'noJourney' }
}
