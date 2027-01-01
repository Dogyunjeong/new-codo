import type { StepWithOutcome } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isStepShareable } from '../../../components/cards/isStepShareable'
import { createHeldPromise, renderHookForTest } from '../../../../test_support/renderHookForTest'
import { useStepPrivacy } from './useStepPrivacy'

const { saveStepPrivate, showToast } = vi.hoisted(() => ({
  saveStepPrivate: vi.fn(),
  showToast: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../../test_support/renderHookForTest')).fakeReactHooks,
}))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('../../../components/common/Toast', () => ({ useToast: () => ({ showToast }) }))
vi.mock('../step-privacy/saveStepPrivate', () => ({ saveStepPrivate }))

const publicStep = {
  id: 'step',
  isPrivate: false,
  journey: { isPrivate: false },
} as StepWithOutcome
const privateStep: StepWithOutcome = { ...publicStep, isPrivate: true }

describe('useStepPrivacy', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    saveStepPrivate.mockResolvedValue(undefined)
  })

  it('shows the change and its share state before it is saved', async () => {
    const save = createHeldPromise()
    saveStepPrivate.mockReturnValueOnce(save.promise)
    const { render } = renderHookForTest(useStepPrivacy)
    expect(isStepShareable(render().applyPrivacy(publicStep))).toBe(true)

    const change = render().setStepPrivate('step', true)

    const changedStep = render().applyPrivacy(publicStep)
    expect(changedStep.isPrivate).toBe(true)
    expect(isStepShareable(changedStep)).toBe(false)

    save.resolve()
    expect(await change).toBe(true)
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(true)
    expect(showToast).not.toHaveBeenCalled()
  })

  it('leaves the other steps alone', async () => {
    const { render } = renderHookForTest(useStepPrivacy)
    await render().setStepPrivate('step', true)

    expect(render().applyPrivacy({ ...publicStep, id: 'other' }).isPrivate).toBe(false)
  })

  it.each([
    { step: publicStep, isPrivate: true, message: 'makePrivate' },
    { step: privateStep, isPrivate: false, message: 'showToEveryone' },
  ])('undoes a change that fails: $message', async ({ step, isPrivate, message }) => {
    saveStepPrivate.mockRejectedValueOnce(new Error('refused'))
    const { render } = renderHookForTest(useStepPrivacy)

    expect(await render().setStepPrivate('step', isPrivate)).toBe(false)

    expect(render().applyPrivacy(step).isPrivate).toBe(step.isPrivate)
    expect(showToast.mock.calls).toEqual([
      [{ variant: 'error', message: `journey.detail.visibilityErrors.${message}` }],
    ])
  })

  it('saves a second tap after the first one, and both end the same way', async () => {
    const firstSave = createHeldPromise()
    saveStepPrivate
      .mockReturnValueOnce(firstSave.promise)
      .mockRejectedValueOnce(new Error('refused'))
    const { render } = renderHookForTest(useStepPrivacy)

    const firstChange = render().setStepPrivate('step', true)
    const secondChange = render().setStepPrivate('step', false)
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(false)
    expect(saveStepPrivate).toHaveBeenCalledTimes(1)
    firstSave.resolve()

    expect(await Promise.all([firstChange, secondChange])).toEqual([false, false])
    expect(saveStepPrivate.mock.calls).toEqual([
      ['step', true],
      ['step', false],
    ])
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(true)
    expect(showToast).toHaveBeenCalledTimes(1)
  })

  it('can change again after a failure', async () => {
    saveStepPrivate.mockRejectedValueOnce(new Error('refused'))
    const { render } = renderHookForTest(useStepPrivacy)
    await render().setStepPrivate('step', true)

    expect(await render().setStepPrivate('step', true)).toBe(true)
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(true)
  })

  it('keeps a tap over a reload that began before it, and drops it after a later one', async () => {
    const { render } = renderHookForTest(useStepPrivacy)
    const endSlowReload = render().trackPrivacyReload()
    await render().setStepPrivate('step', true)

    endSlowReload()
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(true)

    const endLaterReload = render().trackPrivacyReload()
    endLaterReload()
    expect(render().applyPrivacy(publicStep).isPrivate).toBe(false)
  })
})
