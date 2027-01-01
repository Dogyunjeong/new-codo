import type { AuthorDetails } from '@base/shared-types'
import type { PersonListItem } from '../../components/discover/discoverTypes'
import { ProfileService } from '../../services/ProfileService'
import { loadUnfollowedPersonListItems } from './loadPersonListItems'

const MAX_PEOPLE_TO_FOLLOW = 10

export const loadFollowedUserIds = async (currentUserId: string): Promise<Set<string>> => {
  const followedUsers = await ProfileService.getInstance().getFollowing(currentUserId)

  return new Set(followedUsers.map((followedUser) => followedUser.userId))
}

/** The owners and authors, each once, without the signed-in person and the people they follow. */
export const loadPeopleToFollow = async (
  ownersAndAuthors: AuthorDetails[],
  currentUserId: string,
  followedUserIds: Set<string>,
  followReadAt: number,
): Promise<PersonListItem[]> => {
  const uniquePeople = [
    ...new Map(ownersAndAuthors.map((person) => [person.userId, person])).values(),
  ]
  const peopleToFollow = uniquePeople.filter(
    ({ userId, username }) =>
      // Steps outlive a deleted account, whose author then has no username.
      username !== '' && userId !== currentUserId && !followedUserIds.has(userId),
  )

  return loadUnfollowedPersonListItems(peopleToFollow.slice(0, MAX_PEOPLE_TO_FOLLOW), followReadAt)
}
