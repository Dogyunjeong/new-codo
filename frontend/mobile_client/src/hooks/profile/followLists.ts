import type { UserSummary } from '@base/shared-types'
import { ProfileService } from '../../services/ProfileService'
import type { FollowChange } from './followChangeEvents'

export interface FollowLists {
  username: string
  following: UserSummary[]
  followers: UserSummary[]
  /** Everyone the signed-in user follows, whoever's lists these are */
  followedUserIds: ReadonlySet<string>
}

const getUserIds = (people: UserSummary[]) => people.map((person) => person.userId)

const loadIsHiddenByBlock = async (
  userId: string,
  ownUserId: string | undefined,
): Promise<boolean> => {
  if (userId === ownUserId) {
    return false
  }

  const { isBlockedByMe, isBlockingMe } = await ProfileService.getInstance().getRelationship(userId)
  return isBlockedByMe || isBlockingMe
}

/**
 * Null when the person whose lists these are does not exist. Also null across a
 * block, because someone who was blocked must not be able to tell.
 */
export const loadFollowLists = async (
  userId: string,
  ownUserId: string | undefined,
): Promise<FollowLists | null> => {
  const profileService = ProfileService.getInstance()
  const followingRequest = profileService.getFollowing(userId)
  const ownFollowingRequest =
    ownUserId && ownUserId !== userId ? profileService.getFollowing(ownUserId) : followingRequest

  const [profile, following, followers, ownFollowing, isHiddenByBlock] = await Promise.all([
    profileService.getProfile(userId),
    followingRequest,
    profileService.getFollowers(userId),
    ownFollowingRequest,
    loadIsHiddenByBlock(userId, ownUserId),
  ])

  if (!profile || isHiddenByBlock) {
    return null
  }

  return {
    username: profile.username,
    following,
    followers,
    followedUserIds: new Set(getUserIds(ownFollowing)),
  }
}

/** Only changes whom the signed-in user follows; the lists stay as they were loaded. */
export const applyFollowChange = (
  followedUserIds: ReadonlySet<string>,
  { userId, isFollowing }: FollowChange,
): ReadonlySet<string> => {
  const changedUserIds = new Set(followedUserIds)

  if (isFollowing) {
    return changedUserIds.add(userId)
  }

  changedUserIds.delete(userId)
  return changedUserIds
}

export const removePersonFromFollowLists = (
  lists: FollowLists,
  personUserId: string,
): FollowLists => ({
  ...lists,
  following: lists.following.filter((person) => person.userId !== personUserId),
  followers: lists.followers.filter((person) => person.userId !== personUserId),
})
