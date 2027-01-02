import type { StepDetails, StepPage } from '@base/shared-types'
import { describe, expect, it, vi } from 'vitest'
import { loadStepsAfter } from './stepFeedPages'

const toSteps = (...stepIds: string[]) => stepIds.map((id) => ({ id }) as StepDetails)

const createLoadPage = (pages: Record<string, StepPage>) =>
  vi.fn(async (cursor = 'start') => pages[cursor])

describe('loadStepsAfter', () => {
  it('loads the first page without a cursor', async () => {
    const loadPage = createLoadPage({ start: { steps: toSteps('a', 'b'), nextCursor: 'second' } })

    expect(await loadStepsAfter(loadPage, [])).toEqual({
      steps: toSteps('a', 'b'),
      nextCursor: 'second',
    })
    expect(loadPage.mock.calls).toEqual([[undefined]])
  })

  it('adds only steps that are not listed yet', async () => {
    const loadPage = createLoadPage({
      second: { steps: toSteps('b', 'c', 'c'), nextCursor: null },
    })

    expect(await loadStepsAfter(loadPage, toSteps('a', 'b'), 'second')).toEqual({
      steps: toSteps('a', 'b', 'c'),
      nextCursor: null,
    })
  })

  it('goes on past pages with nothing new', async () => {
    const loadPage = createLoadPage({
      start: { steps: [], nextCursor: 'second' },
      second: { steps: toSteps('a'), nextCursor: 'third' },
      third: { steps: toSteps('a'), nextCursor: 'fourth' },
      fourth: { steps: toSteps('b'), nextCursor: null },
    })
    const firstPage = await loadStepsAfter(loadPage, [])

    expect(firstPage).toEqual({ steps: toSteps('a'), nextCursor: 'third' })
    expect(await loadStepsAfter(loadPage, firstPage.steps, 'third')).toEqual({
      steps: toSteps('a', 'b'),
      nextCursor: null,
    })
  })

  it('ends with an empty last page', async () => {
    const loadPage = createLoadPage({ start: { steps: [], nextCursor: null } })

    expect(await loadStepsAfter(loadPage, [])).toEqual({ steps: [], nextCursor: null })
  })

  it('fails when a page fails', async () => {
    const loadPage = vi.fn().mockRejectedValue(new Error('offline'))

    await expect(loadStepsAfter(loadPage, [])).rejects.toThrow('offline')
  })
})
