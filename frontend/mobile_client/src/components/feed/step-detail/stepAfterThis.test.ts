import type { StepExcerpt, StepWithNeighbors } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getStepAfterThis } from './stepAfterThis'

const journey = { journeyId: 'journey-1' } as StepWithNeighbors['journey']
const nextStep = { stepId: 'step-2' } as StepExcerpt

const makeStep = (changes: Partial<StepWithNeighbors>): StepWithNeighbors =>
  ({ stepId: 'step-1', journey, nextStep: null, moment: 'up', ...changes }) as StepWithNeighbors

describe('getStepAfterThis', () => {
  it('goes on to the next step, for the author as well', () => {
    expect(getStepAfterThis(makeStep({ nextStep }), false)).toBe('nextStep')
    expect(getStepAfterThis(makeStep({ nextStep }), true)).toBe('nextStep')
  })

  it('says where the author is now below their last step', () => {
    expect(getStepAfterThis(makeStep({}), false)).toBe('whereAuthorIsNow')
  })

  it('asks the author what happened next below their own last step', () => {
    expect(getStepAfterThis(makeStep({}), true)).toBe('whatHappenedNext')
  })

  it('ends without a word for a step outside a journey', () => {
    expect(getStepAfterThis(makeStep({ journey: null }), false)).toBe('none')
    expect(getStepAfterThis(makeStep({ journey: null }), true)).toBe('none')
  })
})
