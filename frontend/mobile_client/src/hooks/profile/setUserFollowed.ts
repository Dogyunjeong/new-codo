import { ProfileService } from '../../services/ProfileService'

/** Follows or unfollows the person on the server. */
export const setUserFollowed = (userId: string, isFollowed: boolean): Promise<void> => {
  const profileService = ProfileService.getInstance()

  if (isFollowed) {
    return profileService.followUser(userId)
  }

  return profileService.unfollowUser(userId)
}
