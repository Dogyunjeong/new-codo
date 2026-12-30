import type { JourneyCategory } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHeldPromise, renderHookForTest } from '../../../../test_support/renderHookForTest'
import { useJourneyCategoryQuestion } from './useJourneyCategoryQuestion'

const { saveJourneyCategory, showToast } = vi.hoisted(() => ({
  saveJourneyCategory: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../../test_support/renderHookForTest')).fakeReactHooks,
}))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('../../../components/common/Toast', () => ({ useToast: () => ({ showToast }) }))
vi.mock('./saveJourneyCategory', () => ({ saveJourneyCategory }))

const onSaved = vi.fn()

const renderQuestion = ({
  category = 'other' as JourneyCategory,
  isJustAddedFirstStep = true,
} = {}) =>
  renderHookForTest(() =>
    useJourneyCategoryQuestion({
      journey: { id: 'journey', category },
      isJustAddedFirstStep,
      onSaved,
    }),
  )

describe('useJourneyCategoryQuestion', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    saveJourneyCategory.mockResolvedValue(undefined)
  })

  it('asks after the first step of a journey without a category', () => {
    expect(renderQuestion().render()).toMatchObject({ isAsked: true, isSaving: false })
  })

  it('does not ask at another time, or when there is a category', () => {
    expect(renderQuestion({ isJustAddedFirstStep: false }).render().isAsked).toBe(false)
    expect(renderQuestion({ category: 'creativity' }).render().isAsked).toBe(false)
  })

  it('saves the chosen category and closes', async () => {
    const save = createHeldPromise()
    saveJourneyCategory.mockReturnValueOnce(save.promise)
    const { render } = renderQuestion()

    const choice = render().chooseCategory('creativity')
    expect(render()).toMatchObject({ isAsked: true, isSaving: true })
    expect(onSaved).not.toHaveBeenCalled()
    save.resolve()
    await choice

    expect(saveJourneyCategory.mock.calls).toEqual([['journey', 'creativity']])
    expect(render()).toMatchObject({ isAsked: false, isSaving: false })
    expect(onSaved).toHaveBeenCalledTimes(1)
  })

  it('ignores a second tap while it saves', async () => {
    const { render } = renderQuestion()
    const { chooseCategory } = render()

    await Promise.all([chooseCategory('creativity'), chooseCategory('health')])

    expect(saveJourneyCategory.mock.calls).toEqual([['journey', 'creativity']])
  })

  it('keeps asking after a failure, and can try again', async () => {
    saveJourneyCategory.mockRejectedValueOnce(new Error('refused'))
    const { render } = renderQuestion()

    await render().chooseCategory('creativity')
    expect(render()).toMatchObject({ isAsked: true, isSaving: false })
    expect(onSaved).not.toHaveBeenCalled()
    expect(showToast.mock.calls).toEqual([
      [{ variant: 'error', message: 'journey.detail.categoryQuestion.error' }],
    ])

    await render().chooseCategory('creativity')
    expect(render().isAsked).toBe(false)
  })

  it('closes without a save when the journey already has the category', async () => {
    const { render } = renderQuestion()

    await render().chooseCategory('other')

    expect(render().isAsked).toBe(false)
    expect(saveJourneyCategory).not.toHaveBeenCalled()
  })

  it('does not ask again once dismissed', () => {
    const { render } = renderQuestion()

    render().dismiss()

    expect(render().isAsked).toBe(false)
  })
})
