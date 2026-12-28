import type { AuthorDetails, JourneyLineStep, StepInspiration, StepMoment } from '@base/shared-types'
import { describe, expect, it } from 'vitest'
import { buildJourneyLineRows } from './buildJourneyLineRows'
import type { JourneyLineRow } from './journeyLineRowTypes'

const priya: AuthorDetails = { userId: 'priya', displayName: 'Priya', username: 'priya' }

const someInspiration: StepInspiration = {
  stepId: 'inspiring-step',
  authorUsername: 'marcus',
  excerpt: 'One stretch before coffee.',
}

interface StepOptions {
  date?: string
  moment?: StepMoment
  inspiredBy?: StepInspiration
  relatedPeople?: AuthorDetails[]
}

const makeStep = (
  id: string,
  { date = '2026-03-01', moment = null, inspiredBy, relatedPeople = [] }: StepOptions = {}
): JourneyLineStep => ({
  id,
  author: { userId: 'emma', displayName: 'Emma', username: 'emma' },
  journey: null,
  isPrivate: false,
  content: `Words of ${id}`,
  photoUrls: [],
  hashtags: [],
  moment,
  isMilestone: false,
  inspiredBy: inspiredBy ?? null,
  happenedAt: new Date(`${date}T09:00:00`),
  createdAt: new Date(`${date}T09:00:00`),
  likesCount: 0,
  commentsCount: 0,
  isLikedByMe: false,
  isSavedByMe: false,
  likedBy: [],
  outcome: { people: relatedPeople, peopleCount: relatedPeople.length, latestStep: null },
})

const makeSteps = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    makeStep(`s${index + 1}`, { date: `2026-03-${String(index + 1).padStart(2, '0')}` })
  )

const buildRows = (
  steps: JourneyLineStep[],
  options: Partial<Parameters<typeof buildJourneyLineRows>[1]> = {}
) =>
  buildJourneyLineRows(steps, {
    isUnfolded: false,
    justAddedStepId: null,
    isLineContinued: true,
    ...options,
  })

const getKeys = (rows: JourneyLineRow[]) => rows.map((row) => row.key)

const findRow = <Kind extends JourneyLineRow['kind']>(
  rows: JourneyLineRow[],
  kind: Kind,
  key: string
) => {
  const foundRow = rows.find((row) => row.kind === kind && row.key === key)

  if (!foundRow) {
    throw new Error(`No ${kind} row with the key ${key} in ${getKeys(rows).join(', ')}`)
  }

  return foundRow as JourneyLineRow & { kind: Kind }
}

describe('buildJourneyLineRows', () => {
  it('has no rows without steps', () => {
    expect(buildRows([])).toEqual([])
  })

  it('curves each step to the side of the next one', () => {
    const rows = buildRows([
      makeStep('low', { moment: 'down' }),
      makeStep('high', { moment: 'up', date: '2026-03-04' }),
      makeStep('plain', { date: '2026-03-06' }),
    ])

    expect(getKeys(rows)).toEqual(['step-low', 'step-high', 'step-plain'])
    expect(findRow(rows, 'step', 'step-low')).toMatchObject({
      enters: 'none',
      leaves: 'right',
      nextStepDate: new Date('2026-03-04T09:00:00'),
    })
    expect(findRow(rows, 'step', 'step-high')).toMatchObject({ enters: 'solid', leaves: 'middle' })
  })

  it('goes on in the middle after the last step only when something stands below it', () => {
    const steps = [makeStep('only', { moment: 'up' })]

    expect(findRow(buildRows(steps), 'step', 'step-only')).toMatchObject({
      leaves: 'middle',
      nextStepDate: null,
      isLastStep: true,
    })
    expect(
      findRow(buildRows(steps, { isLineContinued: false }), 'step', 'step-only').leaves
    ).toBe('none')
  })

  it('shows the year on the first step and where it changes', () => {
    const rows = buildRows([
      makeStep('a', { date: '2025-12-30' }),
      makeStep('b', { date: '2025-12-31' }),
      makeStep('c', { date: '2026-01-01' }),
    ])

    expect(rows.map((row) => row.kind === 'step' && row.isYearShown)).toEqual([true, false, true])
  })

  it('puts the step that inspired a step above it, on the same side', () => {
    const rows = buildRows([
      makeStep('a', { moment: 'down', inspiredBy: someInspiration }),
      makeStep('b', { moment: 'up', inspiredBy: someInspiration }),
    ])

    expect(getKeys(rows)).toEqual(['inspired-by-a', 'step-a', 'inspired-by-b', 'step-b'])
    expect(findRow(rows, 'inspiredBy', 'inspired-by-a')).toMatchObject({
      position: 'left',
      isBeforeFirstStep: true,
    })
    expect(findRow(rows, 'inspiredBy', 'inspired-by-b')).toMatchObject({
      position: 'right',
      isBeforeFirstStep: false,
    })
    expect(findRow(rows, 'step', 'step-a').enters).toBe('solid')
  })

  it('moves the gap and the curve below the related people', () => {
    const rows = buildRows([
      makeStep('a', { moment: 'down', relatedPeople: [priya] }),
      makeStep('b', { moment: 'up', date: '2026-03-04' }),
    ])

    expect(getKeys(rows)).toEqual(['step-a', 'related-people-a', 'gap-before-b', 'step-b'])
    expect(findRow(rows, 'step', 'step-a')).toMatchObject({ leaves: 'left', nextStepDate: null })
    expect(findRow(rows, 'relatedPeople', 'related-people-a')).toMatchObject({
      position: 'left',
      leaves: 'left',
    })
    expect(findRow(rows, 'gap', 'gap-before-b')).toMatchObject({
      position: 'left',
      leaves: 'right',
      earlierDate: new Date('2026-03-01T09:00:00'),
      laterDate: new Date('2026-03-04T09:00:00'),
    })
  })

  it('ends at the related people of the last step', () => {
    const steps = [makeStep('a', { moment: 'up', relatedPeople: [priya] })]

    expect(findRow(buildRows(steps), 'relatedPeople', 'related-people-a').leaves).toBe('middle')
    expect(
      findRow(buildRows(steps, { isLineContinued: false }), 'relatedPeople', 'related-people-a')
        .leaves
    ).toBe('none')
  })

  it('folds a long journey between the first and the last four steps', () => {
    const rows = buildRows(makeSteps(8))

    expect(getKeys(rows)).toEqual([
      'step-s1',
      'fold',
      'gap-before-s5',
      'step-s5',
      'step-s6',
      'step-s7',
      'step-s8',
    ])
    expect(findRow(rows, 'fold', 'fold').foldedSteps.map(({ id }) => id)).toEqual([
      's2',
      's3',
      's4',
    ])
    expect(findRow(rows, 'step', 'step-s1')).toMatchObject({ leaves: 'middle', nextStepDate: null })
    expect(findRow(rows, 'gap', 'gap-before-s5')).toMatchObject({
      position: 'middle',
      earlierDate: new Date('2026-03-04T09:00:00'),
      laterDate: new Date('2026-03-05T09:00:00'),
    })
  })

  it('shows every step and the row that closes the fold once unfolded', () => {
    const rows = buildRows(makeSteps(8), { isUnfolded: true })

    expect(getKeys(rows).slice(0, 4)).toEqual(['step-s1', 'fold', 'gap-before-s2', 'step-s2'])
    expect(rows.filter(({ kind }) => kind === 'step')).toHaveLength(8)
    expect(findRow(rows, 'closeFold', 'fold').foldedSteps).toHaveLength(3)
    expect(findRow(rows, 'gap', 'gap-before-s2').earlierDate).toEqual(
      new Date('2026-03-01T09:00:00')
    )
  })

  it('draws the line down to a step that was just added', () => {
    const rows = buildRows(makeSteps(3), { justAddedStepId: 's3' })

    expect(findRow(rows, 'step', 'step-s2')).toMatchObject({ isDrawnIn: false, isDrawnToNext: true })
    expect(findRow(rows, 'step', 'step-s3')).toMatchObject({ isDrawnIn: true, isDrawnToNext: false })
  })

  it('draws from the gap row when related people stand above the added step', () => {
    const rows = buildRows([makeStep('a', { relatedPeople: [priya] }), makeStep('b')], {
      justAddedStepId: 'b',
    })

    expect(findRow(rows, 'step', 'step-a').isDrawnToNext).toBe(false)
    expect(findRow(rows, 'gap', 'gap-before-b').isDrawnToNext).toBe(true)
  })
})
