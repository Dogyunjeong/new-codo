import { UserSummary } from '@base/shared-types'
import { FollowListTab } from './followListTypes'

interface FollowListPeopleOptions {
  following: UserSummary[]
  followers: UserSummary[]
  followedUserIds: ReadonlySet<string>
}

interface FollowListPeople {
  people: Record<FollowListTab, UserSummary[]>
  totals: Record<FollowListTab, number>
}

/** The follow buttons on this screen don't change whom somebody else follows. */
export const getOtherPersonsPeople = ({
  following,
  followers,
}: FollowListPeopleOptions): FollowListPeople => ({
  people: { following, followers },
  totals: { following: following.length, followers: followers.length },
})

/**
 * On my own lists the buttons change the Following tab: a follower I follow back
 * joins it, and a person I unfollow keeps the row but no longer counts.
 */
export const getOwnPeople = ({
  following,
  followers,
  followedUserIds,
}: FollowListPeopleOptions): FollowListPeople => {
  const loadedFollowingIds = new Set(following.map((person) => person.userId))
  const followedBack = followers.filter(
    ({ userId }) => followedUserIds.has(userId) && !loadedFollowingIds.has(userId),
  )
  const shownFollowing = [...following, ...followedBack]

  return {
    people: { following: shownFollowing, followers },
    totals: {
      following: shownFollowing.filter(({ userId }) => followedUserIds.has(userId)).length,
      followers: followers.length,
    },
  }
}
