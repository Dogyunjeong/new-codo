import type { UserProfile } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { findEditProfileChanges, toEditProfileValues } from './editProfileValues'

const createProfile = (changes: Partial<UserProfile> = {}): UserProfile =>
  ({
    displayName: 'Marcus Bell',
    username: 'marcusbell',
    bio: 'Runner',
    interests: ['fitness'],
    ...changes,
  }) as UserProfile

/** A profile without a name comes from the data layer with the username in its place. */
const namelessProfile = createProfile({ displayName: 'marcusbell' })

describe('the name in Edit Profile', () => {
  it('is left out for someone without a name who changes something else', () => {
    const values = { ...toEditProfileValues(namelessProfile), bio: 'Cyclist' }

    const { profile } = findEditProfileChanges(namelessProfile, values)

    expect(profile).toMatchObject({ bio: 'Cyclist' })
    expect(profile).not.toHaveProperty('displayName')
  })

  it('is left out for someone without a name who changes only their username', () => {
    const values = { ...toEditProfileValues(namelessProfile), username: 'marcus_runs' }

    expect(findEditProfileChanges(namelessProfile, values)).toEqual({
      username: 'marcus_runs',
      profile: undefined,
    })
  })

  it('is sent without outer spaces when it was changed', () => {
    const profile = createProfile()
    const values = { ...toEditProfileValues(profile), displayName: '  Marcus B.  ' }

    expect(findEditProfileChanges(profile, values).profile?.displayName).toBe('Marcus B.')
  })

  it('does not count as changed when only outer spaces were added', () => {
    const profile = createProfile()
    const values = { ...toEditProfileValues(profile), displayName: ' Marcus Bell ' }

    expect(findEditProfileChanges(profile, values)).toEqual({
      username: undefined,
      profile: undefined,
    })
  })
})
