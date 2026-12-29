import type { StepDetails } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createHeldPromise,
  renderHookForTest,
} from '../../../../hooks/journey/detail/renderHookForTest'
import { useRelatedSteps } from './useRelatedSteps'

const mocks = vi.hoisted(() => ({
  getStepsInspiredBy: vi.fn(),
  translate: (key: string) => key,
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../../hooks/journey/detail/renderHookForTest')).fakeReactHooks,
}))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: mocks.translate }) }))
vi.mock('../../../../services/PostService', () => ({
  PostService: { getInstance: () => ({ getStepsInspiredBy: mocks.getStepsInspiredBy }) },
}))

const makeStep = (id: string, displayName: string) =>
  ({
    id,
    author: { userId: id, displayName, username: `user-${id}` },
    content: `Words of ${id}`,
    photoUrls: [],
    happenedAt: new Date('2026-03-01T09:00:00'),
    createdAt: new Date('2026-04-01T09:00:00'),
  }) as unknown as StepDetails

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('useRelatedSteps', () => {
  beforeEach(() => {
    mocks.getStepsInspiredBy.mockResolvedValue([makeStep('a', 'Priya'), makeStep('b', '')])
  })

  it('lists who related, on the day their step happened', async () => {
    const { render } = renderHookForTest(() => useRelatedSteps())
    render().open('mine')

    expect(render()).toMatchObject({ isVisible: true, isLoading: true })
    await flushPromises()

    expect(mocks.getStepsInspiredBy).toHaveBeenCalledWith('mine')
    expect(render()).toMatchObject({
      isLoading: false,
      relatedSteps: [
        {
          stepId: 'a',
          personName: 'Priya',
          excerpt: 'Words of a',
          date: new Date('2026-03-01T09:00:00'),
        },
        { stepId: 'b', personName: 'user-b' },
      ],
    })
  })

  it('can try again after it failed', async () => {
    mocks.getStepsInspiredBy.mockRejectedValueOnce(new Error('offline'))
    const { render } = renderHookForTest(() => useRelatedSteps())
    render().open('mine')
    await flushPromises()

    expect(render()).toMatchObject({ hasFailed: true, isLoading: false })

    render().retry()
    await flushPromises()

    expect(render()).toMatchObject({ hasFailed: false, isLoading: false })
    expect(render().relatedSteps).toHaveLength(2)
  })

  it('ignores the answer for a step that is no longer open', async () => {
    const slowAnswer = createHeldPromise()
    mocks.getStepsInspiredBy.mockReturnValueOnce(
      slowAnswer.promise.then(() => [makeStep('late', 'Late')])
    )
    const { render } = renderHookForTest(() => useRelatedSteps())
    render().open('first')
    render().close()

    expect(render().isVisible).toBe(false)

    render().open('second')
    await flushPromises()
    slowAnswer.resolve()
    await flushPromises()

    expect(render().relatedSteps.map(({ stepId }) => stepId)).toEqual(['a', 'b'])
  })
})
