import type { JourneySummary, UserProfile } from '@base/shared-types'
import { describe, expect, it, vi } from 'vitest'
import type { ProfileOverview } from './profileData'
import { withFollowing, withPersonBlocked } from './profileOverviewChanges'

vi.mock('../../services/PostService', () => ({ PostService: {} }))
vi.mock('../../services/ProfileService', () => ({ ProfileService: {} }))

const makeOverview = (followersCount: number, isFollowing: boolean): ProfileOverview => ({
  profile: { userId: 'mina', followersCount } as UserProfile,
  journeys: [{ id: 'journey-1' } as JourneySummary],
  isFollowing,
  isBlockedByMe: false,
})

describe('withFollowing', () => {
  it('moves the follower count along with the follow', () => {
    expect(withFollowing(makeOverview(4, false), true)).toEqual(makeOverview(5, true))
    expect(withFollowing(makeOverview(5, true), false)).toEqual(makeOverview(4, false))
  })

  it('returns the same overview when the change arrives twice', () => {
    const overview = makeOverview(4, true)

    expect(withFollowing(overview, true)).toBe(overview)
  })

  it('never counts below zero', () => {
    expect(withFollowing(makeOverview(0, true), false).profile.followersCount).toBe(0)
  })
})

describe('withPersonBlocked', () => {
  it('leaves only the profile of the blocked person', () => {
    const overview = makeOverview(4, true)

    expect(withPersonBlocked(overview, 'mina')).toEqual({
      profile: overview.profile,
      journeys: [],
      isFollowing: false,
      isBlockedByMe: true,
    })
  })

  it('changes nothing for another person, or without a loaded profile', () => {
    const overview = makeOverview(4, true)

    expect(withPersonBlocked(overview, 'joon')).toBe(overview)
    expect(withPersonBlocked(undefined, 'mina')).toBeUndefined()
    expect(withPersonBlocked(null, 'mina')).toBeNull()
  })
})
