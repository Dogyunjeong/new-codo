import type { JourneyCategory, UserSummary } from '@base/shared-types'
import type { PersonListItem } from '../../components/discover/discoverTypes'
import { ProfileService } from '../../services/ProfileService'

const loadNewestPublicJourneyCategory = async (userId: string): Promise<JourneyCategory | null> => {
  const newestJourneysFirst = await ProfileService.getInstance().getJourneySummaries(userId)
  const newestPublicJourney = newestJourneysFirst.find((journey) => !journey.isPrivate)

  return newestPublicJourney?.category ?? null
}

/** For people of whom it is already known that the signed-in person doesn't follow them. */
export const loadUnfollowedPersonListItems = async (
  users: UserSummary[],
  followReadAt: number,
): Promise<PersonListItem[]> =>
  Promise.all(
    users.map(async (user) => ({
      user,
      newestJourneyCategory: await loadNewestPublicJourneyCategory(user.userId),
      isMe: false,
      isFollowedByMe: false,
      followReadAt,
    })),
  )

const loadIsFollowedByMe = async (userId: string): Promise<boolean> => {
  const { isFollowing } = await ProfileService.getInstance().getRelationship(userId)

  return isFollowing
}

const loadPersonListItem = async (
  user: UserSummary,
  currentUserId: string,
): Promise<PersonListItem> => {
  const followReadAt = Date.now()
  const isMe = user.userId === currentUserId
  const [newestJourneyCategory, isFollowedByMe] = await Promise.all([
    loadNewestPublicJourneyCategory(user.userId),
    isMe ? false : loadIsFollowedByMe(user.userId),
  ])

  return { user, newestJourneyCategory, isMe, isFollowedByMe, followReadAt }
}

/**
 * Asks per person whether the signed-in person follows them: a search finds only
 * a few people, while someone can follow hundreds.
 */
export const loadPersonListItems = async (
  users: UserSummary[],
  currentUserId: string,
): Promise<PersonListItem[]> =>
  Promise.all(users.map((user) => loadPersonListItem(user, currentUserId)))
