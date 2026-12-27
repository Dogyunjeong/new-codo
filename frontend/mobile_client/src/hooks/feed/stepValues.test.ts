import type { StepDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { withLike, withoutQuoteOf } from './stepValues'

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
