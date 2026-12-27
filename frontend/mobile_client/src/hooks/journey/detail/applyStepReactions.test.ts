import type { StepDetails } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { applyStepReactions } from './applyStepReactions'

const makeStep = (likesCount: number) =>
  ({ isLikedByMe: false, isSavedByMe: false, likesCount }) as StepDetails

describe('applyStepReactions', () => {
  it('applies the like, its count and the save', () => {
    expect(applyStepReactions(makeStep(2), { isLikedByMe: true, isSavedByMe: true })).toEqual({
      isLikedByMe: true,
      isSavedByMe: true,
      likesCount: 3,
    })
  })

  it.each([true, false])('shows a stored count below zero as 0 when liked is %s', (isLikedByMe) => {
    const step = applyStepReactions(makeStep(-2), { isLikedByMe, isSavedByMe: false })

    expect(step.likesCount).toBe(0)
  })
})
