import type { AuthorDetails, StepOnLine } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getStepPerson, getWithYouPeople } from './stepPeople'

const alex = { userId: 'alex', username: 'alexr', displayName: 'Alex Rivera' } as AuthorDetails
const priya = {
  userId: 'priya',
  username: 'priya_s',
  displayName: '',
  avatarUrl: 'priya.jpg',
} as AuthorDetails

const reader = { name: 'Emma Chen', avatarUrl: 'emma.jpg', isMe: true }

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

describe('getWithYouPeople', () => {
  const getPeople = (isLikedByMe: boolean) =>
    getWithYouPeople({ likedBy: [alex, priya], isLikedByMe } as StepOnLine, reader)

  it('starts with the reader when they are with the author', () => {
    expect(getPeople(true).map((person) => person.name)).toEqual([
      'Emma Chen',
      'Alex Rivera',
      'priya_s',
    ])
    expect(getPeople(true)[0].isMe).toBe(true)
  })

  it('leaves the reader out when they are not', () => {
    expect(getPeople(false).map((person) => person.name)).toEqual(['Alex Rivera', 'priya_s'])
  })
})
