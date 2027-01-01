import { expect, it, vi } from 'vitest'
import { getLastShownStepId, markStepShown, subscribeToShownStep } from './shownCreatedStep'

it('remembers the last shown step and tells who listens', () => {
  const listener = vi.fn()
  const unsubscribe = subscribeToShownStep(listener)
  expect(getLastShownStepId()).toBeNull()

  markStepShown('one')
  expect(getLastShownStepId()).toBe('one')
  expect(listener).toHaveBeenCalledTimes(1)

  unsubscribe()
  markStepShown('two')
  expect(getLastShownStepId()).toBe('two')
  expect(listener).toHaveBeenCalledTimes(1)
})
