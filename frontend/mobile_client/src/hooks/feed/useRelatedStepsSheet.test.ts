import type { StepDetails } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHeldPromise, renderHookForTest } from '../../../test_support/renderHookForTest'
import { useRelatedStepsSheet } from './useRelatedStepsSheet'

const mocks = vi.hoisted(() => ({ getStepsInspiredBy: vi.fn() }))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../test_support/renderHookForTest')).fakeReactHooks,
}))
vi.mock('../../services/PostService', () => ({
  PostService: { getInstance: () => ({ getStepsInspiredBy: mocks.getStepsInspiredBy }) },
}))

const relatedSteps = [{ id: 'step-2' }, { id: 'step-3' }] as StepDetails[]

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('useRelatedStepsSheet', () => {
  beforeEach(() => {
    mocks.getStepsInspiredBy.mockReset().mockResolvedValue(relatedSteps)
  })

  it('loads the steps that were inspired by the given step', async () => {
    const { render } = renderHookForTest(() => useRelatedStepsSheet())
    render().openRelatedSteps('step-1')

    expect(render()).toMatchObject({ isOpen: true, isLoading: true, relatedSteps: [] })
    await flushPromises()

    expect(mocks.getStepsInspiredBy).toHaveBeenCalledWith('step-1')
    expect(render()).toMatchObject({ isLoading: false, hasFailed: false, relatedSteps })
  })

  it('can try again after it failed', async () => {
    mocks.getStepsInspiredBy.mockRejectedValueOnce(new Error('offline'))
    const { render } = renderHookForTest(() => useRelatedStepsSheet())
    render().openRelatedSteps('step-1')
    await flushPromises()

    expect(render()).toMatchObject({ hasFailed: true, isLoading: false, relatedSteps: [] })

    render().reloadRelatedSteps()
    await flushPromises()

    expect(render()).toMatchObject({ hasFailed: false, isLoading: false, relatedSteps })
  })

  it('ignores the answer for a step that is no longer open', async () => {
    const slowAnswer = createHeldPromise()
    mocks.getStepsInspiredBy.mockReturnValueOnce(
      slowAnswer.promise.then(() => [{ id: 'late-step' }]),
    )
    const { render } = renderHookForTest(() => useRelatedStepsSheet())
    render().openRelatedSteps('step-1')
    render().closeRelatedSteps()

    expect(render().isOpen).toBe(false)

    render().openRelatedSteps('step-4')
    await flushPromises()
    slowAnswer.resolve()
    await flushPromises()

    expect(render()).toMatchObject({ isOpen: true, relatedSteps })
  })
})
