import type { AuthorDetails, JourneyLineStep } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getStepAnswers } from './getStepAnswers'

const emma: AuthorDetails = { userId: 'emma', displayName: 'Emma', username: 'emma' }
const priya: AuthorDetails = { userId: 'priya', displayName: 'Priya', username: 'priya' }

const step = {
  author: emma,
  likedBy: [priya],
  likesCount: 87,
  commentsCount: 14,
  isLikedByMe: false,
} as unknown as JourneyLineStep

describe('getStepAnswers', () => {
  it('names the people who are with the owner and counts the comments', () => {
    expect(getStepAnswers(step, { isOwnJourney: true, ownerFirstName: 'Emma' })).toEqual({
      withYouPeople: [{ name: 'Priya', avatarUrl: undefined }],
      withYouCount: 87,
      commentsCount: 14,
    })
  })

  it('puts the owner first when they are with their own step', () => {
    const answers = getStepAnswers(
      { ...step, isLikedByMe: true },
      { isOwnJourney: true, ownerFirstName: 'Emma' }
    )

    expect(answers.withYouPeople?.map(({ isMe }) => Boolean(isMe))).toEqual([true, false])
  })

  it('tells a visitor only how many people are with the owner', () => {
    expect(getStepAnswers(step, { isOwnJourney: false, ownerFirstName: 'Emma' })).toEqual({
      withYouPeople: [],
      withYouCount: 87,
      otherAuthorName: 'Emma',
    })
  })

  it('names the visitor, and nobody else, when they are with the owner', () => {
    const answers = getStepAnswers(
      { ...step, isLikedByMe: true },
      { isOwnJourney: false, ownerFirstName: 'Emma' }
    )

    expect(answers).toEqual({
      withYouPeople: [{ name: '', isMe: true }],
      withYouCount: 87,
      otherAuthorName: 'Emma',
    })
  })
})
