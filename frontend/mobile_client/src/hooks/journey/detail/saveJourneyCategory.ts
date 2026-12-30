import type { JourneyCategory } from '@base/shared-types'
import { ProfileService } from '../../../services/ProfileService'
import { failWhenTooSlow } from '../../saving/failWhenTooSlow'
import { getWriteQueue } from '../../saving/writeQueue'

const SAVE_TIMEOUT_MS = 15_000

/** Sends the category alone, so the journey's other fields and its cover stay as they are. */
export const saveJourneyCategory = async (journeyId: string, category: JourneyCategory) => {
  const writeCategory = () => ProfileService.getInstance().updateJourney(journeyId, { category })

  await failWhenTooSlow(getWriteQueue(`journeys/${journeyId}`).add(writeCategory), SAVE_TIMEOUT_MS)
}
