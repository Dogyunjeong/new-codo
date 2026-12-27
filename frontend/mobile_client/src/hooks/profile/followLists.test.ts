import type { UserSummary } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { applyFollowChange, loadFollowLists, removePersonFromFollowLists } from './followLists'

const { profileService } = vi.hoisted(() => ({
  profileService: {
    getProfile: vi.fn(),
    getFollowing: vi.fn(),
    getFollowers: vi.fn(),
    getRelationship: vi.fn(),
  },
}))

vi.mock('../../services/ProfileService', () => ({
  ProfileService: { getInstance: () => profileService },
}))

const person = (userId: string) => ({ userId }) as UserSummary

describe('loadFollowLists', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    profileService.getProfile.mockResolvedValue({ username: 'mina' })
    profileService.getFollowers.mockResolvedValue([person('fan')])
    profileService.getFollowing.mockImplementation(async (userId: string) => [
      person(`followed-by-${userId}`),
    ])
    profileService.getRelationship.mockResolvedValue({ isBlockedByMe: false, isBlockingMe: false })
  })

  it('reads the own list once, and asks for no relationship with oneself', async () => {
    const lists = await loadFollowLists('me', 'me')

    expect(lists?.followedUserIds).toEqual(new Set(['followed-by-me']))
    expect(profileService.getFollowing).toHaveBeenCalledTimes(1)
    expect(profileService.getRelationship).not.toHaveBeenCalled()
  })

  it("marks whom the signed-in user follows in another person's lists", async () => {
    const lists = await loadFollowLists('mina', 'me')

    expect(lists?.following).toEqual([person('followed-by-mina')])
    expect(lists?.followedUserIds).toEqual(new Set(['followed-by-me']))
  })

  it.each([
    { isBlockedByMe: true, isBlockingMe: false },
    { isBlockedByMe: false, isBlockingMe: true },
  ])('hides the lists across a block: %o', async (relationship) => {
    profileService.getRelationship.mockResolvedValue(relationship)

    await expect(loadFollowLists('mina', 'me')).resolves.toBeNull()
  })

  it('finds nothing for a person who does not exist', async () => {
    profileService.getProfile.mockResolvedValue(null)

    await expect(loadFollowLists('nobody', 'me')).resolves.toBeNull()
  })
})

describe('applyFollowChange', () => {
  it('adds and removes a person without changing the given set', () => {
    const followedUserIds = new Set(['a'])

    expect(applyFollowChange(followedUserIds, { userId: 'b', isFollowing: true })).toEqual(
      new Set(['a', 'b']),
    )
    expect(applyFollowChange(followedUserIds, { userId: 'a', isFollowing: false })).toEqual(
      new Set(),
    )
    expect(followedUserIds).toEqual(new Set(['a']))
  })
})

describe('removePersonFromFollowLists', () => {
  it('takes the person out of both lists', () => {
    const lists = {
      username: 'mina',
      following: [person('a'), person('b')],
      followers: [person('a')],
      followedUserIds: new Set(['a']),
    }

    expect(removePersonFromFollowLists(lists, 'a')).toEqual({
      ...lists,
      following: [person('b')],
      followers: [],
    })
  })
})
