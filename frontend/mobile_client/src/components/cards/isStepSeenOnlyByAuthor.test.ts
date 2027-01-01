import { describe, expect, it } from 'vitest'
import { isStepSeenOnlyByAuthor } from './isStepSeenOnlyByAuthor'

describe('isStepSeenOnlyByAuthor', () => {
  it('is true when the step or its journey is private', () => {
    expect(isStepSeenOnlyByAuthor({ isPrivate: true, journey: { isPrivate: false } })).toBe(true)
    expect(isStepSeenOnlyByAuthor({ isPrivate: false, journey: { isPrivate: true } })).toBe(true)
    expect(isStepSeenOnlyByAuthor({ isPrivate: true, journey: null })).toBe(true)
  })

  it('is false for a step that everyone can open', () => {
    expect(isStepSeenOnlyByAuthor({ isPrivate: false, journey: { isPrivate: false } })).toBe(false)
    expect(isStepSeenOnlyByAuthor({ isPrivate: false, journey: null })).toBe(false)
  })
})
