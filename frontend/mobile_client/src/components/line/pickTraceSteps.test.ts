import { describe, expect, it } from 'vitest'
import type { JourneyTraceStep } from './journeyTraceTypes'
import { pickTraceSteps } from './pickTraceSteps'

const createSteps = (stepsCount: number, milestoneIndexes: number[] = []): JourneyTraceStep[] =>
  Array.from({ length: stepsCount }, (_, index) => ({
    id: `step-${index}`,
    moment: null,
    isMilestone: milestoneIndexes.includes(index),
    date: new Date(2025, 0, index + 1),
  }))

describe('pickTraceSteps', () => {
  it('keeps every step that fits', () => {
    const steps = createSteps(10)

    expect(pickTraceSteps(steps, 10)).toBe(steps)
  })

  it('keeps the first and the last step, in order, without showing one twice', () => {
    const steps = createSteps(200)
    const pickedSteps = pickTraceSteps(steps, 20)
    const pickedIndexes = pickedSteps.map((step) => steps.indexOf(step))

    expect(pickedSteps).toHaveLength(20)
    expect(new Set(pickedIndexes).size).toBe(20)
    expect(pickedIndexes).toEqual([...pickedIndexes].sort((first, second) => first - second))
    expect(pickedIndexes[0]).toBe(0)
    expect(pickedIndexes[19]).toBe(199)
  })

  it('prefers a milestone to the steps around it', () => {
    const steps = createSteps(200, [37, 120])
    const pickedSteps = pickTraceSteps(steps, 20)

    expect(pickedSteps).toContain(steps[37])
    expect(pickedSteps).toContain(steps[120])
  })

  it('always shows the kept steps, also when they are neighbours', () => {
    const steps = createSteps(200, [98])
    const pickedSteps = pickTraceSteps(steps, 20, ['step-100', 'step-101', 'step-150'])

    expect(pickedSteps).toEqual(expect.arrayContaining([steps[100], steps[101], steps[150]]))
    expect(pickedSteps).toHaveLength(21)
    expect(pickTraceSteps(steps, 2, ['step-100'])).toEqual([steps[0], steps[100], steps[199]])
  })

  it('shows the first and the last step when hardly anything fits', () => {
    const steps = createSteps(5)

    expect(pickTraceSteps(steps, 1)).toEqual([steps[0], steps[4]])
    expect(pickTraceSteps(steps, 2)).toEqual([steps[0], steps[4]])
  })
})
