import type { StepWithOutcome } from '@base/shared-types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHookForTest } from '../../../../test_support/renderHookForTest'
import { useJustAddedStep } from './useJustAddedStep'

interface CreatedStep {
  stepId: string
  journeyId: string
}

const { modal } = vi.hoisted(() => ({ modal: { lastCreatedStep: null as unknown } }))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  ...(await import('../../../../test_support/renderHookForTest')).fakeReactHooks,
}))
vi.mock('expo-router', async () => ({
  useFocusEffect: (await import('../../../../test_support/renderHookForTest')).useFakeFocusEffect,
}))
vi.mock('../../../contexts/AddStepModalContext', () => ({ useAddStepModal: () => modal }))

const NOTHING_ADDED = { justAddedStepId: null, isJustAddedFirstStep: false }
const reload = vi.fn()

const createSteps = (...ids: string[]) => ids.map((id) => ({ id }) as StepWithOutcome)

/** The step ids differ per test: which one was shown last is remembered for the whole app. */
const createStep = (stepId: string, journeyId = 'journey') => {
  modal.lastCreatedStep = { stepId, journeyId } satisfies CreatedStep
}

const openPage = (initialSteps: StepWithOutcome[]) => {
  const page = { steps: initialSteps }
  const hook = renderHookForTest(() => useJustAddedStep('journey', page.steps, reload))

  return { ...hook, page }
}

describe('useJustAddedStep', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    modal.lastCreatedStep = null
  })

  it('has nothing to show when no step was added', () => {
    expect(openPage(createSteps('old')).render()).toEqual(NOTHING_ADDED)
    expect(reload).not.toHaveBeenCalled()
  })

  it('ignores a step that was added to another journey', () => {
    createStep('elsewhere', 'another-journey')

    expect(openPage(createSteps('old')).render()).toEqual(NOTHING_ADDED)
    expect(reload).not.toHaveBeenCalled()
  })

  it('finds the added step without a reload', () => {
    createStep('found')

    expect(openPage(createSteps('old', 'found')).render()).toEqual({
      justAddedStepId: 'found',
      isJustAddedFirstStep: false,
    })
    expect(reload).not.toHaveBeenCalled()
  })

  it('knows the first step of a journey', () => {
    createStep('first')

    expect(openPage(createSteps('first')).render()).toEqual({
      justAddedStepId: 'first',
      isJustAddedFirstStep: true,
    })
  })

  it('reloads once when the added step is not there yet', () => {
    createStep('missing')
    const { render, page } = openPage(createSteps('old'))
    expect(render()).toEqual(NOTHING_ADDED)
    page.steps = createSteps('old')
    render()
    expect(reload).toHaveBeenCalledTimes(1)

    page.steps = createSteps('old', 'missing')

    expect(render().justAddedStepId).toBe('missing')
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('leaves the reload to the page for a step that is added while it is open', () => {
    const { render, page } = openPage(createSteps('old'))
    render()
    createStep('while-open')
    render()
    expect(reload).not.toHaveBeenCalled()

    page.steps = createSteps('old', 'while-open')

    expect(render().justAddedStepId).toBe('while-open')
  })

  it('ends when the reader leaves, also for the next visit', () => {
    createStep('left')
    const { render, leavePage } = openPage(createSteps('left'))
    render()
    expect(render().justAddedStepId).toBe('left')

    leavePage()

    expect(render()).toEqual(NOTHING_ADDED)
    expect(openPage(createSteps('left')).render()).toEqual(NOTHING_ADDED)
    expect(reload).not.toHaveBeenCalled()
  })

  it('moves on to a newer step', () => {
    createStep('one')
    const { render, page } = openPage(createSteps('one'))
    render()
    createStep('two')
    page.steps = createSteps('one', 'two')

    expect(render()).toEqual({ justAddedStepId: 'two', isJustAddedFirstStep: false })
    expect(render().justAddedStepId).toBe('two')
  })

  it('ends when the added step is deleted', () => {
    createStep('deleted')
    const { render, page } = openPage(createSteps('old', 'deleted'))
    render()
    page.steps = createSteps('old')

    expect(render()).toEqual(NOTHING_ADDED)
    expect(reload).not.toHaveBeenCalled()
  })
})
