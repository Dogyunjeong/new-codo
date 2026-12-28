import type { AuthorDetails, StepStory } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadCurrentOwnLine } from './loadCurrentOwnLine'
import type { OwnLine } from './loadOwnLine'
import { createStepChangeRecord } from './stepChangeRecord'
import type { StepChange } from './stepChanges'

const { loadOwnLine } = vi.hoisted(() => ({ loadOwnLine: vi.fn() }))

vi.mock('./loadOwnLine', () => ({ loadOwnLine }))

const makeOwnLine = (lastStepId: string): OwnLine => ({
  type: 'lastStep',
  lastStep: {
    id: lastStepId,
    author: { userId: 'me', username: 'me' } as AuthorDetails,
    inspiredBy: null,
    previousStep: null,
    outcome: { people: [], peopleCount: 0, latestStep: null },
  } as unknown as StepStory,
})

describe('loadCurrentOwnLine', () => {
  beforeEach(() => vi.resetAllMocks())

  it('keeps an update made while the line was loading', async () => {
    const stepChangeRecord = createStepChangeRecord()
    const madePrivate: StepChange = {
      type: 'updated',
      stepId: 'last',
      applyChange: (step) => ({ ...step, isPrivate: true }),
    }
    loadOwnLine.mockImplementation(async () => {
      stepChangeRecord.addChange(madePrivate)
      return makeOwnLine('last')
    })

    await expect(loadCurrentOwnLine('me', stepChangeRecord)).resolves.toMatchObject({
      type: 'lastStep',
      lastStep: { id: 'last', isPrivate: true },
    })
  })

  it('loads again when the last step was deleted while the line was loading', async () => {
    const stepChangeRecord = createStepChangeRecord()
    loadOwnLine
      .mockImplementationOnce(async () => {
        stepChangeRecord.addChange({ type: 'deleted', stepId: 'last' })
        return makeOwnLine('last')
      })
      .mockResolvedValueOnce(makeOwnLine('before'))

    await expect(loadCurrentOwnLine('me', stepChangeRecord)).resolves.toEqual(makeOwnLine('before'))
    expect(loadOwnLine).toHaveBeenCalledTimes(2)
  })
})
