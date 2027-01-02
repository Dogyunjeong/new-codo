import type { StepDetails, StepPage } from '@base/shared-types'
import { describe, expect, it, vi } from 'vitest'
import { createStepChangeRecord } from '../feed/stepChangeRecord'
import { applyStepChange, loadNewSteps, LoadStepPage } from './stepFeedPages'

const toSteps = (...stepIds: string[]) =>
  stepIds.map((id) => ({ id, content: '', author: { userId: `author-${id}` } }) as StepDetails)

const createLoadPage = (pages: Record<string, StepPage>) =>
  vi.fn(async (cursor = 'start') => pages[cursor])

const load = (loadPage: LoadStepPage, listedSteps: StepDetails[] = [], cursor?: string) =>
  loadNewSteps({ loadPage, listedSteps, cursor, stepChangeRecord: createStepChangeRecord() })

describe('loadNewSteps', () => {
  it('loads the first page without a cursor', async () => {
    const page = { steps: toSteps('a', 'b'), nextCursor: 'second' }
    const loadPage = createLoadPage({ start: page })

    expect(await load(loadPage)).toEqual(page)
    expect(loadPage.mock.calls).toEqual([[undefined]])
  })

  it('gives only steps that are not listed yet', async () => {
    const loadPage = createLoadPage({
      second: { steps: toSteps('b', 'c', 'c'), nextCursor: null },
    })

    expect(await load(loadPage, toSteps('a', 'b'), 'second')).toEqual({
      steps: toSteps('c'),
      nextCursor: null,
    })
  })

  it('goes on past pages with nothing new', async () => {
    const loadPage = createLoadPage({
      start: { steps: [], nextCursor: 'second' },
      second: { steps: toSteps('a'), nextCursor: 'third' },
      third: { steps: toSteps('b'), nextCursor: 'fourth' },
    })

    expect(await load(loadPage, toSteps('a'))).toEqual({
      steps: toSteps('b'),
      nextCursor: 'fourth',
    })
  })

  it('ends with an empty last page', async () => {
    const loadPage = createLoadPage({ start: { steps: [], nextCursor: null } })

    expect(await load(loadPage)).toEqual({ steps: [], nextCursor: null })
  })

  it('fails when a page fails', async () => {
    await expect(load(vi.fn().mockRejectedValue(new Error('offline')))).rejects.toThrow('offline')
  })

  it('applies the changes made while the page was on its way', async () => {
    const stepChangeRecord = createStepChangeRecord()
    const loadPage = async () => {
      stepChangeRecord.addChange({ type: 'deleted', stepId: 'a' })
      stepChangeRecord.addChange({ type: 'authorBlocked', userId: 'author-b', username: 'b' })
      stepChangeRecord.addChange({
        type: 'updated',
        stepId: 'c',
        applyChange: (step) => ({ ...step, content: 'edited' }),
      })

      return { steps: toSteps('a', 'b', 'c', 'd'), nextCursor: null }
    }
    const { steps } = await loadNewSteps({ loadPage, listedSteps: [], stepChangeRecord })

    expect(steps.map(({ id, content }) => [id, content])).toEqual([
      ['c', 'edited'],
      ['d', ''],
    ])
  })
})

describe('applyStepChange', () => {
  it('leaves other steps as they are', () => {
    const steps = toSteps('a', 'b')

    expect(applyStepChange(steps, { type: 'deleted', stepId: 'other' })).toEqual(steps)
  })
})
