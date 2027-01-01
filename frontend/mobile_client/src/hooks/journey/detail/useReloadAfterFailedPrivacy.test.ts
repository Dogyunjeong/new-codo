import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createHeldPromise, renderHookForTest } from '../../../../test_support/renderHookForTest'
import { useReloadAfterFailedPrivacy } from './useReloadAfterFailedPrivacy'

const { reload, saveStepPrivacy, waitUntilStepPrivacySettles } = vi.hoisted(() => ({
  reload: vi.fn(),
  saveStepPrivacy: vi.fn(),
  waitUntilStepPrivacySettles: vi.fn(),
}))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../../test_support/renderHookForTest')).fakeReactHooks,
}))
vi.mock('../step-privacy/stepPrivacyQueue', () => ({ waitUntilStepPrivacySettles }))

describe('useReloadAfterFailedPrivacy', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    reload.mockResolvedValue(undefined)
  })

  it('does not reload after a change that was saved', async () => {
    saveStepPrivacy.mockResolvedValue(true)
    const { render } = renderHookForTest(() => useReloadAfterFailedPrivacy(saveStepPrivacy, reload))

    await expect(render()('step', true)).resolves.toBe(true)

    expect(saveStepPrivacy).toHaveBeenCalledWith('step', true)
    expect(waitUntilStepPrivacySettles).not.toHaveBeenCalled()
    expect(reload).not.toHaveBeenCalled()
  })

  it('reports a failure at once and reloads only when the server holds the final answer', async () => {
    const settling = createHeldPromise()
    saveStepPrivacy.mockResolvedValue(false)
    waitUntilStepPrivacySettles.mockReturnValue(settling.promise)
    const { render } = renderHookForTest(() => useReloadAfterFailedPrivacy(saveStepPrivacy, reload))

    await expect(render()('step', false)).resolves.toBe(false)

    expect(waitUntilStepPrivacySettles).toHaveBeenCalledWith('step')
    expect(reload).not.toHaveBeenCalled()

    settling.resolve()
    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  })
})
