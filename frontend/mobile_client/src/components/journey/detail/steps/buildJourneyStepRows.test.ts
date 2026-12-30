import type { StepWithOutcome } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { buildJourneyStepRows } from './buildJourneyStepRows'

const makeSteps = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `s${index + 1}` }) as StepWithOutcome)

const getKeys = (
  steps: StepWithOutcome[],
  options: Partial<Parameters<typeof buildJourneyStepRows>[1]> = {},
) =>
  buildJourneyStepRows(steps, { isUnfolded: false, justAddedStepId: null, ...options }).map(
    ({ key }) => key,
  )

describe('buildJourneyStepRows', () => {
  it('shows every step of a short journey, the oldest first', () => {
    expect(getKeys(makeSteps(3))).toEqual(['step-s1', 'step-s2', 'step-s3'])
  })

  it('has no rows without steps', () => {
    expect(getKeys([])).toEqual([])
  })

  it('folds the middle of a long journey and counts it', () => {
    const rows = buildJourneyStepRows(makeSteps(12), { isUnfolded: false, justAddedStepId: null })

    expect(rows.map(({ key }) => key)).toEqual([
      'step-s1',
      'fold',
      'step-s9',
      'step-s10',
      'step-s11',
      'step-s12',
    ])
    expect(rows[1]).toMatchObject({ foldedStepsCount: 7, isUnfolded: false })
  })

  it('keeps the fold above the steps it opened, so they can be hidden again', () => {
    const rows = buildJourneyStepRows(makeSteps(12), { isUnfolded: true, justAddedStepId: null })

    expect(rows).toHaveLength(13)
    expect(rows[1]).toMatchObject({ kind: 'fold', foldedStepsCount: 7, isUnfolded: true })
    expect(rows.map(({ key }) => key).filter((key) => key !== 'fold')).toEqual(
      makeSteps(12).map(({ id }) => `step-${id}`),
    )
  })

  it('never hides a step that was just added with an old date', () => {
    expect(getKeys(makeSteps(12), { justAddedStepId: 's5' })).toContain('step-s5')
  })
})
