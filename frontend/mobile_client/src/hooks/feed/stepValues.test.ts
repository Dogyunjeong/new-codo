import type { StepDetails, StepExcerpt, StepStory } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { withLike, withoutQuote, withoutQuoteOf, withPrivacy } from './stepValues'

const makeStep = (values: Partial<StepDetails>) => values as StepDetails

describe('withLike', () => {
  it('moves the count along with the like', () => {
    const step = makeStep({ isLikedByMe: false, likesCount: 2 })
    const likedStep = withLike(step, true)

    expect(likedStep).toEqual({ isLikedByMe: true, likesCount: 3 })
    expect(withLike(likedStep, false)).toEqual(step)
  })

  it('returns the same step when the change arrives twice', () => {
    const step = makeStep({ isLikedByMe: true, likesCount: 2 })

    expect(withLike(step, true)).toBe(step)
  })

  it('never counts below zero', () => {
    const step = makeStep({ isLikedByMe: true, likesCount: 0 })

    expect(withLike(step, false).likesCount).toBe(0)
  })

  it('keeps what a richer kind of step has', () => {
    const story = { isLikedByMe: false, likesCount: 0, source: 'woojoolearn', journeySteps: [] as StepExcerpt[] } as StepStory
    const likedStory: StepStory = withLike(story, true)

    expect(likedStory).toEqual({ isLikedByMe: true, likesCount: 1, source: 'woojoolearn', journeySteps: [] })
  })
})

describe('withPrivacy', () => {
  it('changes only the choice for the step, not the one for its journey', () => {
    const journey = { isPrivate: false } as StepDetails['journey']
    const step = makeStep({ isPrivate: false, journey })

    expect(withPrivacy(step, true)).toEqual({ isPrivate: true, journey })
  })

  it('returns the same step when the change arrives twice', () => {
    const step = makeStep({ isPrivate: true })

    expect(withPrivacy(step, true)).toBe(step)
  })
})

describe('withoutQuote', () => {
  it('takes away the quote', () => {
    const quote = { authorUsername: 'mina' } as StepDetails['inspiredBy']

    expect(withoutQuote(makeStep({ inspiredBy: quote })).inspiredBy).toBeNull()
  })

  it('returns the same step when it has no quote', () => {
    const step = makeStep({ inspiredBy: null })

    expect(withoutQuote(step)).toBe(step)
  })
})

describe('withoutQuoteOf', () => {
  const quote = { authorUsername: 'mina' } as StepDetails['inspiredBy']

  it('takes away a quote of the person', () => {
    expect(withoutQuoteOf(makeStep({ inspiredBy: quote }), 'mina').inspiredBy).toBeNull()
  })

  it('keeps a quote of someone else, and a step without a quote', () => {
    const quotingStep = makeStep({ inspiredBy: quote })
    const plainStep = makeStep({ inspiredBy: null })

    expect(withoutQuoteOf(quotingStep, 'joon')).toBe(quotingStep)
    expect(withoutQuoteOf(plainStep, 'mina')).toBe(plainStep)
  })
})
