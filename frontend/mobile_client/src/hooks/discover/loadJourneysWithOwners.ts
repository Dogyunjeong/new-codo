import type { JourneySummary, UserProfile } from '@base/shared-types'
import type { JourneyWithOwner } from '../../components/discover/discoverTypes'
import { ProfileService } from '../../services/ProfileService'

/** Adds each journey's owner, in the same order. A journey whose owner no longer exists is left out. */
export const loadJourneysWithOwners = async (
  journeys: JourneySummary[],
): Promise<JourneyWithOwner[]> => {
  const ownerIds = [...new Set(journeys.map((journey) => journey.userId))]
  const owners = await Promise.all(
    ownerIds.map((ownerId) => ProfileService.getInstance().getProfile(ownerId)),
  )
  const existingOwners = owners.filter((owner): owner is UserProfile => owner !== null)
  const ownersById = new Map(existingOwners.map((owner) => [owner.userId, owner]))

  return journeys.flatMap((journey) => {
    const owner = ownersById.get(journey.userId)

    return owner ? [{ journey, owner }] : []
  })
}
