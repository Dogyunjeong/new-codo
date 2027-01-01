import type { AuthorDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getStepPerson } from './getStepPerson'

const alex = { userId: 'alex', username: 'alexr', displayName: 'Alex Rivera' } as AuthorDetails
const priya = {
  userId: 'priya',
  username: 'priya_s',
  displayName: '',
  avatarUrl: 'priya.jpg',
} as AuthorDetails

describe('getStepPerson', () => {
  it('names a person and leaves "You" to the reader', () => {
    expect(getStepPerson(alex, 'emma')).toEqual({
      name: 'Alex Rivera',
      avatarUrl: undefined,
      isMe: false,
    })
    expect(getStepPerson(alex, 'alex').isMe).toBe(true)
  })

  it('uses the username of a person without a name', () => {
    expect(getStepPerson(priya, 'emma')).toMatchObject({ name: 'priya_s', avatarUrl: 'priya.jpg' })
  })

  it('knows nobody as the reader when there is no reader', () => {
    expect(getStepPerson(alex, undefined).isMe).toBe(false)
  })
})
