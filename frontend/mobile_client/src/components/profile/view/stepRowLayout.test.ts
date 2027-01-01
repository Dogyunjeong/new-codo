import { describe, expect, it } from 'vitest'
import { getStepRowLayout, isInspirationShownIn } from './stepRowLayout'

describe('how a step looks on a profile', () => {
  it('shows a saved step of someone else as a card with its author', () => {
    expect(getStepRowLayout('saved', false)).toBe('card')
  })

  it('shows an own saved step in the timeline, where its bookmark can take it out again', () => {
    expect(getStepRowLayout('saved', true)).toBe('timeline')
  })

  it.each(['mySteps', 'related'] as const)('shows every step of %s in the timeline', (tabId) => {
    expect(getStepRowLayout(tabId, true)).toBe('timeline')
    // On the profile of someone else no step is your own.
    expect(getStepRowLayout(tabId, false)).toBe('timeline')
  })

  it('names the inspiring step only in Related', () => {
    expect(isInspirationShownIn('related')).toBe(true)
    expect(isInspirationShownIn('mySteps')).toBe(false)
    expect(isInspirationShownIn('saved')).toBe(false)
  })
})
