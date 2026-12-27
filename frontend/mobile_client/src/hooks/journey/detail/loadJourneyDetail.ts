import type { JourneySummary, StepDetails, UserProfile } from '@base/shared-types'
import { FirebaseError } from 'firebase/app'
import { PostService } from '../../../services/PostService'
import { ProfileService } from '../../../services/ProfileService'
import { requireServerConnection } from './requireServerConnection'

export interface JourneyDetail {
  journey: JourneySummary
  /** Null when the owner's account no longer exists. */
  owner: UserProfile | null
  isFollowingOwner: boolean
  /** Newest first */
  steps: StepDetails[]
}

const isPermissionDeniedError = (error: unknown): boolean =>
  error instanceof FirebaseError && error.code === 'permission-denied'

const loadIsFollowing = async (ownerId: string, viewerId: string | undefined): Promise<boolean> => {
  if (ownerId === viewerId) {
    return false
  }

  const { isFollowing } = await ProfileService.getInstance().getRelationship(ownerId)
  return isFollowing
}

const loadReadableJourneyDetail = async (
  journeyId: string,
  viewerId: string | undefined,
): Promise<JourneyDetail | null> => {
  const profileService = ProfileService.getInstance()
  const [journey, steps] = await Promise.all([
    profileService.getJourneySummary(journeyId),
    PostService.getInstance().getStepsByJourney(journeyId),
    requireServerConnection(journeyId),
  ])

  if (!journey) {
    return null
  }

  const [owner, isFollowingOwner] = await Promise.all([
    profileService.getProfile(journey.userId),
    loadIsFollowing(journey.userId, viewerId),
  ])

  return {
    // The security rules hide an old journey that has no `isPrivate` yet, so it counts as private.
    journey: { ...journey, isPrivate: journey.isPrivate !== false },
    owner,
    isFollowingOwner,
    steps,
  }
}

/** Null when the journey was deleted or is someone else's private one. */
export const loadJourneyDetail = async (
  journeyId: string,
  viewerId: string | undefined,
): Promise<JourneyDetail | null> => {
  try {
    return await loadReadableJourneyDetail(journeyId, viewerId)
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return null
    }

    throw error
  }
}
