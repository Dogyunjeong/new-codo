import { describe, expect, it } from 'vitest'
import { foldJourneySteps } from './foldJourneySteps'

const createSteps = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `${index + 1}` }))

const foldToIds = (count: number, { isUnfolded = false, mustShowStepIds = [] as string[] } = {}) => {
  const { canFold, firstSteps, hiddenSteps, lastSteps } = foldJourneySteps(createSteps(count), {
    isUnfolded,
    mustShowStepIds,
  })
  const joinIds = (steps: { id: string }[]) => steps.map(({ id }) => id).join(' ')

  return [canFold, joinIds(firstSteps), joinIds(hiddenSteps), joinIds(lastSteps)]
}

describe('foldJourneySteps', () => {
  it('shows a journey without steps as it is', () => {
    expect(foldToIds(0)).toEqual([false, '', '', ''])
  })

  it('does not hide a single step', () => {
    expect(foldToIds(6)).toEqual([false, '1 2 3 4 5 6', '', ''])
  })

  it('hides the middle from two steps on', () => {
    expect(foldToIds(7)).toEqual([true, '1', '2 3', '4 5 6 7'])
  })

  it('shows every step once unfolded, and can fold again', () => {
    expect(foldToIds(7, { isUnfolded: true })).toEqual([true, '1', '', '2 3 4 5 6 7'])
  })

  it('keeps a step that must be shown out of the hidden part', () => {
    expect(foldToIds(12, { mustShowStepIds: ['3'] })).toEqual([
      true,
      '1 2 3',
      '4 5 6 7 8',
      '9 10 11 12',
    ])
    expect(foldToIds(12, { mustShowStepIds: ['7'] })).toEqual([
      true,
      '1',
      '2 3 4 5 6',
      '7 8 9 10 11 12',
    ])
  })

  it('does not fold when the steps that must be shown leave too little to hide', () => {
    expect(foldToIds(8, { mustShowStepIds: ['3'] })).toEqual([false, '1 2 3 4 5 6 7 8', '', ''])
  })

  it('ignores steps that are shown anyway or are not in the journey', () => {
    expect(foldToIds(7, { mustShowStepIds: ['1', '7', 'gone'] })).toEqual([
      true,
      '1',
      '2 3',
      '4 5 6 7',
    ])
  })
})
