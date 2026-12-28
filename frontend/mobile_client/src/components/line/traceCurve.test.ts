import { describe, expect, it } from 'vitest'
import { getTraceCurvePath } from './traceCurve'

describe('getTraceCurvePath', () => {
  it('comes in beside the avatar from the start of the trace, like my-journeys.html', () => {
    expect(getTraceCurvePath({ x: 8, y: 36 })).toBe('M8 36 V54 Q8 70 24 70 H46')
  })

  it('comes in from above when the step is further on, clear of the words below', () => {
    expect(getTraceCurvePath({ x: 223.31, y: 24 })).toBe('M223.3 24 V44 C223.3 50 60 50 60 56')
  })
})
