import { describe, expect, it } from 'vitest'
import { getStepPerson } from './getStepPerson'

describe('getStepPerson', () => {
  it('uses the name and the photo', () => {
    const person = getStepPerson({
      userId: 'emma',
      displayName: 'Emma Stone',
      username: 'emma',
      avatarUrl: 'https://example.com/emma.jpg',
    })

    expect(person).toEqual({ name: 'Emma Stone', avatarUrl: 'https://example.com/emma.jpg' })
  })

  it('uses the username of someone without a name', () => {
    expect(getStepPerson({ userId: 'emma', displayName: '', username: 'emma' }).name).toBe('emma')
  })
})
