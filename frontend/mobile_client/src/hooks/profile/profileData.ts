import type {
  JourneySummary,
  StepDetails,
  UserProfile,
  UserRelationship,
} from '@base/shared-types'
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
  /** The signed-in user blocked this person: only the name and the photo may show. */
  isBlockedByMe: boolean
}

type FollowAndBlockState = Pick<
  UserRelationship,
  'isFollowing' | 'isBlockedByMe' | 'isBlockingMe'
>

const RELATIONSHIP_WITH_MYSELF: FollowAndBlockState = {
  isFollowing: false,
  isBlockedByMe: false,
  isBlockingMe: false,
}

const loadRelationship = async ({
  userId,
  isOwnProfile,
}: ProfileOwner): Promise<FollowAndBlockState> => {
  if (isOwnProfile) {
    return RELATIONSHIP_WITH_MYSELF
  }

  return ProfileService.getInstance().getRelationship(userId)
}

/** What is left of a profile after the signed-in user blocked the person. */
export const toBlockedOverview = (profile: UserProfile): ProfileOverview => ({
  profile,
  journeys: [],
  isFollowing: false,
  isBlockedByMe: true,
})

/**
 * Null when nobody has this id. Also null when this person blocked the signed-in
 * user, who must not be able to tell the difference.
 */
export const loadProfileOverview = async (
  profileOwner: ProfileOwner,
): Promise<ProfileOverview | null> => {
  const { userId, isOwnProfile } = profileOwner
  const profileService = ProfileService.getInstance()
  const [profile, journeys, relationship] = await Promise.all([
    profileService.getProfile(userId),
    profileService.getJourneySummaries(userId),
    loadRelationship(profileOwner),
  ])

  // The app creates it at sign-in, so this is a failure the next load can solve.
  if (!profile && isOwnProfile) {
    throw new Error('Own profile not found')
  }

  if (!profile) {
    return null
  }

  // First, also when both blocked each other: not finding someone I blocked
  // would tell me that they blocked me too.
  if (relationship.isBlockedByMe) {
    return toBlockedOverview(profile)
  }

  if (relationship.isBlockingMe) {
    return null
  }

  return { profile, journeys, isFollowing: relationship.isFollowing, isBlockedByMe: false }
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
