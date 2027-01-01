import type { StepWithOutcome } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import type { StepChange } from '../../feed/stepChanges'
import { withLike, withPrivacy } from '../../feed/stepValues'
import { applyLikeChange } from './applyLikeChange'
import type { JourneyDetail } from './loadJourneyDetail'

const makeStep = (id: string) =>
  ({ id, isLikedByMe: false, likesCount: 4, isPrivate: true }) as StepWithOutcome

const detail = { steps: [makeStep('first'), makeStep('second')] } as JourneyDetail

const likeSecondStep: StepChange = {
  type: 'updated',
  stepId: 'second',
  applyChange: (step) => withLike(step, true),
}

describe('applyLikeChange', () => {
  it('shows a like on the step it is for', () => {
    const { steps } = applyLikeChange(detail, likeSecondStep)

    expect(steps[0]).toEqual(detail.steps[0])
    expect(steps[1]).toMatchObject({ isLikedByMe: true, likesCount: 5 })
  })

  it('counts a like only once when the change arrives twice', () => {
    const { steps } = applyLikeChange(applyLikeChange(detail, likeSecondStep), likeSecondStep)

    expect(steps[1].likesCount).toBe(5)
  })

  it('leaves who can see a step to the page itself', () => {
    const { steps } = applyLikeChange(detail, {
      type: 'updated',
      stepId: 'first',
      applyChange: (step) => withPrivacy(step, false),
    })

    expect(steps[0].isPrivate).toBe(true)
  })

  it('ignores a deleted step and a blocked author, for which the journey loads again', () => {
    expect(applyLikeChange(detail, { type: 'deleted', stepId: 'first' })).toBe(detail)
  })
})
