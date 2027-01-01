import { describe, expect, it } from 'vitest'
import { foldJourneySteps } from './foldJourneySteps'

const createSteps = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ id: `${index + 1}` }))

const foldToIds = (count: number, mustShowStepId: string | null = null) => {
  const foldedJourney = foldJourneySteps(createSteps(count), mustShowStepId)

  if (!foldedJourney) {
    return null
  }

  const { firstSteps, foldedSteps, lastSteps } = foldedJourney

  return [firstSteps, foldedSteps, lastSteps].map((steps) => steps.map(({ id }) => id).join(' '))
}

describe('foldJourneySteps', () => {
  it('does not fold a journey without steps', () => {
    expect(foldToIds(0)).toBeNull()
  })

  it('does not fold a single step', () => {
    expect(foldToIds(6)).toBeNull()
  })

  it('folds the middle from two steps on', () => {
    expect(foldToIds(7)).toEqual(['1', '2 3', '4 5 6 7'])
  })

  it('keeps a step that must be shown out of the folded part', () => {
    expect(foldToIds(12, '3')).toEqual(['1 2 3', '4 5 6 7 8', '9 10 11 12'])
    expect(foldToIds(12, '7')).toEqual(['1', '2 3 4 5 6', '7 8 9 10 11 12'])
  })

  it('does not fold when the step that must be shown leaves too little to fold', () => {
    expect(foldToIds(8, '3')).toBeNull()
  })

  it.each(['1', '7', 'gone'])(
    'ignores step %s, which is shown anyway or is not in the journey',
    (stepId) => {
      expect(foldToIds(7, stepId)).toEqual(['1', '2 3', '4 5 6 7'])
    },
  )
})
