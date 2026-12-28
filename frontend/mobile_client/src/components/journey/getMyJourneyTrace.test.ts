import type { StepAnswer, StepMark } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getMyJourneyTrace } from './getMyJourneyTrace'

const buildStepMark = (stepId: string, happenedAt: string): StepMark => ({
  stepId,
  happenedAt: new Date(happenedAt),
  moment: null,
  isMilestone: false,
  isPrivate: false,
})

const buildAnswerTo = (ownStep: StepMark): StepAnswer => ({
  ownStep,
  answer: {
    stepId: 'answer',
    author: { userId: 'emma', displayName: 'Emma', username: 'emma' },
    excerpt: 'Me too',
    hasPhotos: false,
    moment: null,
    isMilestone: false,
    isPrivate: false,
    happenedAt: new Date('2026-05-03'),
  },
})

const olderStep = buildStepMark('older', '2026-05-01')
const newerStep = buildStepMark('newer', '2026-05-02')

describe('getMyJourneyTrace', () => {
  it('keeps the steps in order, on the day they happened', () => {
    const { steps } = getMyJourneyTrace({
      latestSteps: [olderStep, { ...newerStep, moment: 'down', isMilestone: true }],
      latestAnswer: null,
    })

    expect(steps).toEqual([
      { id: 'older', date: new Date('2026-05-01'), moment: null, isMilestone: false },
      { id: 'newer', date: new Date('2026-05-02'), moment: 'down', isMilestone: true },
    ])
  })

  it('gives the answered step the curve', () => {
    const { relatedStepId } = getMyJourneyTrace({
      latestSteps: [olderStep, newerStep],
      latestAnswer: buildAnswerTo(olderStep),
    })

    expect(relatedStepId).toBe('older')
  })

  it('has no curve when the answered step is too old for the line', () => {
    const { relatedStepId } = getMyJourneyTrace({
      latestSteps: [newerStep],
      latestAnswer: buildAnswerTo(olderStep),
    })

    expect(relatedStepId).toBeUndefined()
  })

  it('has no curve without an answer', () => {
    const trace = getMyJourneyTrace({ latestSteps: [newerStep], latestAnswer: null })

    expect(trace.relatedStepId).toBeUndefined()
  })
})
