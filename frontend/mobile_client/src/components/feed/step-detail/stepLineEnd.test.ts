import type { StepExcerpt, StepOnLine } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getExitToLineEnd, getStepLineEnd } from './stepLineEnd'

const journey = { journeyId: 'journey-1' } as StepOnLine['journey']
const nextStep = { stepId: 'step-2' } as StepExcerpt

const makeStep = (changes: Partial<StepOnLine>): StepOnLine =>
  ({ stepId: 'step-1', journey, nextStep: null, moment: 'up', ...changes }) as StepOnLine

describe('getStepLineEnd', () => {
  it('goes on to the next step, for the author as well', () => {
    expect(getStepLineEnd(makeStep({ nextStep }), false)).toBe('nextStep')
    expect(getStepLineEnd(makeStep({ nextStep }), true)).toBe('nextStep')
  })

  it('says where the author is now below their last step', () => {
    expect(getStepLineEnd(makeStep({}), false)).toBe('whereAuthorIsNow')
  })

  it('asks the author what happened next below their own last step', () => {
    expect(getStepLineEnd(makeStep({}), true)).toBe('whatHappenedNext')
  })

  it('ends without a word for a step outside a journey', () => {
    expect(getStepLineEnd(makeStep({ journey: null }), false)).toBe('none')
    expect(getStepLineEnd(makeStep({ journey: null }), true)).toBe('none')
  })
})

describe('getExitToLineEnd', () => {
  it('stays at the side of the step on the way to the next one', () => {
    expect(getExitToLineEnd('nextStep', 'up')).toBe('right')
    expect(getExitToLineEnd('nextStep', 'down')).toBe('left')
  })

  it('is dotted below the last step of a journey', () => {
    expect(getExitToLineEnd('whereAuthorIsNow', 'up')).toBe('open')
    expect(getExitToLineEnd('whatHappenedNext', null)).toBe('open')
  })

  it('stops below a step outside a journey', () => {
    expect(getExitToLineEnd('none', 'up')).toBe('none')
  })
})
