import { describe, expect, it } from 'vitest'
import { isStepShareable } from './isStepShareable'

describe('isStepShareable', () => {
  it('is true for a step that everyone can open', () => {
    expect(isStepShareable({ isPrivate: false, journey: { isPrivate: false } })).toBe(true)
    expect(isStepShareable({ isPrivate: false, journey: null })).toBe(true)
  })

  it('is false when the step or its journey is private', () => {
    expect(isStepShareable({ isPrivate: true, journey: { isPrivate: false } })).toBe(false)
    expect(isStepShareable({ isPrivate: false, journey: { isPrivate: true } })).toBe(false)
  })
})
