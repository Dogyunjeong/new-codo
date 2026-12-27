import type { JourneySummary } from '@base/shared-types'
import { ProfileService } from '../../services/ProfileService'

/**
 * The signed-in user's journeys. Throws when they can't be loaded, also without
 * a connection: Firestore then answers a list with an empty one instead of an
 * error, which would tell someone with journeys to create their first. Reading
 * a single document does throw, so an empty list only counts after that worked.
 */
export const loadMyJourneys = async (userId: string): Promise<JourneySummary[]> => {
  const profileService = ProfileService.getInstance()
  const journeys = await profileService.getJourneySummaries(userId)

  if (journeys.length > 0) {
    return journeys
  }

  const profile = await profileService.getProfile(userId)

  if (!profile?.journeysCount) {
    return []
  }

  // The connection came back between the two reads. The count itself can be out
  // of date, so this second answer decides, even when it is empty.
  return profileService.getJourneySummaries(userId)
}
