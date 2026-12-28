import type { StepMoment } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { getJourneyTrace, getJourneyTraceHeight, getJourneyTraceRingTop } from './getJourneyTrace'
import type { JourneyTraceStep } from './journeyTraceTypes'

const createStep = (
  date: string,
  moment: StepMoment = null,
  isMilestone = false,
): JourneyTraceStep => ({ id: date, date: new Date(`${date}T12:00:00Z`), moment, isMilestone })

const burnoutSteps = [
  createStep('2025-05-12', 'down', true),
  createStep('2025-05-13'),
  createStep('2025-05-14', 'down'),
  createStep('2025-05-16'),
  createStep('2025-05-18'),
  createStep('2025-05-20', 'up'),
  createStep('2025-05-22', 'down'),
  createStep('2025-05-24', 'up'),
  createStep('2025-05-28', 'down'),
  createStep('2025-05-30'),
  createStep('2025-06-01'),
  createStep('2025-06-04', 'up', true),
]

const getDotXs = (steps: JourneyTraceStep[], width: number) =>
  getJourneyTrace(steps, width).dots.map(({ x }) => Math.round(x * 10) / 10)

const getSpaces = (xs: number[]) => xs.slice(1).map((x, index) => x - xs[index])

// The expected values are copied from "From Burnout to Balance" in
// mobile_client_designs/purpose: journey.html (324 wide) and profile.html (358 wide).
describe('getJourneyTrace', () => {
  it('draws the line of the mockup', () => {
    expect(getJourneyTrace(burnoutSteps, 324).linePath).toBe(
      'M8 36 C17.4 36 17.4 24 26.9 24 C36.3 24 36.3 36 45.7 36 C57.9 36 57.9 24 70.1 24 ' +
        'C82.3 24 82.3 24 94.5 24 C106.7 24 106.7 12 118.9 12 C131.1 12 131.1 36 143.2 36 ' +
        'C155.4 36 155.4 12 167.6 12 C183.3 12 183.3 36 198.9 36 C211.1 36 211.1 24 223.3 24 ' +
        'C235.5 24 235.5 24 247.7 24 C261.9 24 261.9 12 276 12',
    )
  })

  it('has larger dots for milestones', () => {
    expect(getJourneyTrace(burnoutSteps, 324).dots.map(({ radius }) => radius)).toEqual([
      5, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 5,
    ])
  })

  it('has a dotted end, level with the last step', () => {
    expect(getJourneyTrace(burnoutSteps, 324).openEndPath).toBe('M287 12 H320')
    expect(getJourneyTrace(burnoutSteps, 358).openEndPath).toBe('M321 12 H354')
  })

  it('fits a wider screen', () => {
    expect(getDotXs(burnoutSteps, 358)).toEqual([
      8, 29.3, 50.5, 78, 105.5, 132.9, 160.4, 187.9, 223.2, 250.6, 278.1, 310,
    ])
  })

  it('is only a dotted line without steps', () => {
    expect(getJourneyTrace([], 324)).toEqual({
      linePath: null,
      openEndPath: 'M8 12 H320',
      curvePath: null,
      gapLabel: null,
      dots: [],
    })
    expect(getJourneyTraceHeight(0)).toBe(24)
    expect(getJourneyTraceHeight(1)).toBe(48)
  })

  it('has one dot and a long dotted end after one step', () => {
    expect(getJourneyTrace([createStep('2025-05-12', 'up')], 324)).toEqual({
      linePath: null,
      openEndPath: 'M19 12 H320',
      curvePath: null,
      gapLabel: null,
      dots: [{ x: 8, y: 12, radius: 3 }],
    })
  })

  it('keeps steps of the same day apart', () => {
    const steps = [createStep('2025-05-12'), createStep('2025-05-12'), createStep('2025-05-12')]

    expect(getDotXs(steps, 324)).toEqual([8, 142, 276])
  })

  it('leaves room for the other steps beside a very long gap', () => {
    const steps = [
      createStep('2020-01-01'),
      createStep('2020-01-02'),
      createStep('2020-01-03'),
      createStep('2025-01-03'),
    ]
    const spaces = getSpaces(getJourneyTrace(steps, 324).dots.map(({ x }) => x))

    expect(spaces[2]).toBeGreaterThan(spaces[0] * 3)
    expect(spaces[0]).toBeGreaterThan(20)
  })

  it('never runs backwards when dates are out of order', () => {
    const steps = [createStep('2025-05-12'), createStep('2025-05-01'), createStep('2025-05-20')]
    const spaces = getSpaces(getJourneyTrace(steps, 324).dots.map(({ x }) => x))

    expect(spaces.every((space) => space > 0)).toBe(true)
  })

  it('shows as many of very many steps as fit', () => {
    const steps = Array.from({ length: 300 }, (_, index) => ({
      ...createStep('2025-01-01'),
      date: new Date(2025, 0, index + 1),
    }))
    const { dots } = getJourneyTrace(steps, 324)

    expect(dots).toHaveLength(23)
    expect(Math.min(...getSpaces(dots.map(({ x }) => x)))).toBeGreaterThan(6)
  })

  it('stays inside its left edge when there is hardly any room', () => {
    const { openEndPath, dots } = getJourneyTrace(burnoutSteps, 20)

    expect(dots.every(({ x }) => x === 8)).toBe(true)
    expect(openEndPath).toBeNull()
  })
})

// The tops of the ring in journey.html and my-journeys.html are -4, and 20 for `.ring.low`.
describe('getJourneyTraceRingTop', () => {
  it('levels the ring with the last step', () => {
    expect(getJourneyTraceRingTop([createStep('2025-05-12', 'up')])).toBe(-4)
    expect(getJourneyTraceRingTop([createStep('2025-05-12')])).toBe(8)
    expect(getJourneyTraceRingTop([createStep('2025-05-12', 'down')])).toBe(20)
  })

  it('levels the ring with the dotted line of a journey without steps', () => {
    expect(getJourneyTraceRingTop([])).toBe(-4)
  })
})

describe('the related step', () => {
  it('has the curve of my-journeys.html when it is the first step', () => {
    expect(getJourneyTrace(burnoutSteps, 324, { relatedStepId: '2025-05-12' }).curvePath).toBe(
      'M8 36 V54 Q8 70 24 70 H46',
    )
  })

  it('has a curve that leaves its own dot', () => {
    expect(getJourneyTrace(burnoutSteps, 324, { relatedStepId: '2025-05-20' }).curvePath).toMatch(
      /^M118.9 12 V44 /,
    )
  })

  it('has no curve when the id is unknown', () => {
    expect(getJourneyTrace(burnoutSteps, 324, { relatedStepId: 'gone' }).curvePath).toBeNull()
  })

  it('keeps its dot when other steps are left out', () => {
    const steps = Array.from({ length: 300 }, (_, index) => ({
      id: `step-${index}`,
      moment: null,
      isMilestone: false,
      date: new Date(2025, 0, index + 1),
    }))
    const curvePaths = steps.map(
      ({ id }) => getJourneyTrace(steps, 324, { relatedStepId: id }).curvePath,
    )

    expect(curvePaths).not.toContain(null)
  })
})

describe('the label of a long break', () => {
  // "Mindful Living" in my-journeys.html: seven weeks between March 8 and April 26.
  const mindfulSteps = [
    createStep('2025-01-15'),
    createStep('2025-01-19'),
    createStep('2025-01-25', 'up'),
    createStep('2025-01-30', 'down'),
    createStep('2025-02-08'),
    createStep('2025-02-11'),
    createStep('2025-02-15', 'up'),
    createStep('2025-02-23'),
    createStep('2025-02-28', 'down'),
    createStep('2025-03-08'),
    createStep('2025-04-26'),
    createStep('2025-05-18', 'up'),
  ]
  const getGapLabel = (earlierDate: Date, laterDate: Date) =>
    `${Math.round((laterDate.getTime() - earlierDate.getTime()) / 604_800_000)} weeks`

  it('stands over the middle of the break, as high as in the mockup', () => {
    const { dots, gapLabel } = getJourneyTrace(mindfulSteps, 324, { getGapLabel })
    const breakWidth = dots[10].x - dots[9].x

    expect(gapLabel).toMatchObject({ text: '7 weeks', bottom: 29 })
    expect(gapLabel!.left + gapLabel!.width / 2).toBeCloseTo((dots[9].x + dots[10].x) / 2)
    // The mockup has 88.
    expect(breakWidth).toBeCloseTo(89)
    expect(dots[11].x).toBeCloseTo(276)
  })

  it('does not change a journey without a long break', () => {
    expect(getJourneyTrace(burnoutSteps, 324, { getGapLabel })).toEqual(
      getJourneyTrace(burnoutSteps, 324),
    )
  })

  it('is left out, without extra room, when it does not fit', () => {
    expect(getJourneyTrace(mindfulSteps, 200, { getGapLabel })).toEqual(
      getJourneyTrace(mindfulSteps, 200),
    )
    expect(getJourneyTrace(mindfulSteps, 324, { getGapLabel, fontScale: 4 }).gapLabel).toBeNull()
  })

  it('does not take left out steps for a break', () => {
    const steps = Array.from({ length: 300 }, (_, index) => ({
      ...createStep('2025-01-01'),
      id: `step-${index}`,
      date: new Date(2020, 0, index * 7 + 1),
    }))

    expect(getJourneyTrace(steps, 324, { getGapLabel }).gapLabel).toBeNull()
  })
})
