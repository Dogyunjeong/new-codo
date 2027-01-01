import { ProfileOverview, toBlockedOverview } from './profileData'

/** Also moves the follower count. Returns the same overview when nothing changes. */
export const withFollowing = (overview: ProfileOverview, isFollowing: boolean): ProfileOverview => {
  if (overview.isFollowing === isFollowing) {
    return overview
  }

  const { profile } = overview
  const followersCount = Math.max(0, profile.followersCount + (isFollowing ? 1 : -1))

  return { ...overview, isFollowing, profile: { ...profile, followersCount } }
}

/** Undefined until the profile is loaded, and null when it was not found. */
type LoadedOverview = ProfileOverview | null | undefined

export const withPersonBlocked = (
  overview: LoadedOverview,
  blockedUserId: string,
): LoadedOverview => {
  if (overview?.profile.userId !== blockedUserId) {
    return overview
  }

  return toBlockedOverview(overview.profile)
}
