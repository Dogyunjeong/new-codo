import { describe, expect, it } from 'vitest'
import { getMaxLines } from './getMaxLines'

describe('getMaxLines', () => {
  it('keeps the lines at the normal text size', () => {
    expect(getMaxLines(2, 1)).toBe(2)
  })

  it('adds lines for larger text', () => {
    expect(getMaxLines(1, 1.2)).toBe(2)
    expect(getMaxLines(3, 2)).toBe(6)
  })

  it('takes no line away from smaller text', () => {
    expect(getMaxLines(2, 0.8)).toBe(2)
  })
})
