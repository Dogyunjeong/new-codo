import type { JourneySummary, StepDetails, UserProfile } from '@base/shared-types'
import { PostService } from '../../services/PostService'
import { ProfileService } from '../../services/ProfileService'

/** The lists of steps on a profile. Another person's profile only has `mySteps`: theirs. */
export type ProfileTabId = 'mySteps' | 'saved' | 'related'

/** A list that is missing was not loaded yet. */
export type StepLists = Partial<Record<ProfileTabId, StepDetails[]>>

export interface ProfileOwner {
  userId: string
  isOwnProfile: boolean
}

export interface ProfileOverview {
  profile: UserProfile
  journeys: JourneySummary[]
  isFollowing: boolean
}

const loadIsFollowing = async ({ userId, isOwnProfile }: ProfileOwner): Promise<boolean> => {
  if (isOwnProfile) {
    return false
  }

  const { isFollowing } = await ProfileService.getInstance().getRelationship(userId)
  return isFollowing
}

/** Null when nobody has this id. */
export const loadProfileOverview = async (
  profileOwner: ProfileOwner,
): Promise<ProfileOverview | null> => {
  const { userId, isOwnProfile } = profileOwner
  const profileService = ProfileService.getInstance()
  const [profile, journeys, isFollowing] = await Promise.all([
    profileService.getProfile(userId),
    profileService.getJourneySummaries(userId),
    loadIsFollowing(profileOwner),
  ])

  if (profile) {
    return { profile, journeys, isFollowing }
  }

  // The app creates it at sign-in, so this is a failure the next load can solve.
  if (isOwnProfile) {
    throw new Error('Own profile not found')
  }

  return null
}

export const loadStepList = (tabId: ProfileTabId, userId: string): Promise<StepDetails[]> => {
  const postService = PostService.getInstance()

  switch (tabId) {
    case 'mySteps':
      return postService.getStepsByUser(userId)
    case 'saved':
      return postService.getSavedSteps()
    case 'related':
      return postService.getRelatedSteps()
  }
}

/**
 * Loads a list without the rest of the profile. Without a connection Firestore
 * answers a list with "nothing there" instead of an error, but it does refuse to
 * read a single document, so the profile is read along to notice.
 */
export const loadStepListAlone = async (
  tabId: ProfileTabId,
  userId: string,
): Promise<StepDetails[]> => {
  const [steps] = await Promise.all([
    loadStepList(tabId, userId),
    ProfileService.getInstance().getProfile(userId),
  ])

  return steps
}
