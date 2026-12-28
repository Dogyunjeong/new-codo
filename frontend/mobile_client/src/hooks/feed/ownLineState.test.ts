import type { AuthorDetails, StepExcerpt, StepStory } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { applyChangeToOwnLine, isOwnLastStepDeleted, OwnLineState } from './ownLineState'

const lastStep = {
  id: 'last',
  author: { userId: 'me', username: 'me' } as AuthorDetails,
  inspiredBy: null,
  previousStep: { stepId: 'before' } as StepExcerpt,
  outcome: { people: [], peopleCount: 0, latestStep: null },
} as unknown as StepStory

const ownLine: OwnLineState = { type: 'lastStep', lastStep }

describe('isOwnLastStepDeleted', () => {
  it('is true only when the step that Home shows was deleted', () => {
    expect(isOwnLastStepDeleted(ownLine, { type: 'deleted', stepId: 'last' })).toBe(true)
    expect(isOwnLastStepDeleted(ownLine, { type: 'deleted', stepId: 'before' })).toBe(false)
    expect(isOwnLastStepDeleted({ type: 'noJourney' }, { type: 'deleted', stepId: 'last' })).toBe(
      false,
    )
  })
})

describe('applyChangeToOwnLine', () => {
  it('waits for another last step when this one was deleted', () => {
    expect(applyChangeToOwnLine(ownLine, { type: 'deleted', stepId: 'last' })).toEqual({
      type: 'loading',
    })
  })

  it('shows the new values of the last step', () => {
    const applyChange = <Step>(step: Step): Step => ({ ...step, isPrivate: true })
    const changedLine = applyChangeToOwnLine(ownLine, {
      type: 'updated',
      stepId: 'last',
      applyChange,
    })

    expect(changedLine).toMatchObject({ type: 'lastStep', lastStep: { isPrivate: true } })
  })

  it('leaves a line without a last step as it is', () => {
    const noJourney: OwnLineState = { type: 'noJourney' }

    expect(applyChangeToOwnLine(noJourney, { type: 'deleted', stepId: 'last' })).toBe(noJourney)
  })
})
