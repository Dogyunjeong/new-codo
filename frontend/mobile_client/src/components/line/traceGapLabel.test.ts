import { describe, expect, it } from 'vitest'
import { getGapLabelPlace, getLabelledGapWidth } from './traceGapLabel'

describe('getLabelledGapWidth', () => {
  it('grows with the label and the text size', () => {
    const width = getLabelledGapWidth('7 weeks', 1, 5, 268)!

    expect(getLabelledGapWidth('11 months', 1, 5, 268)).toBeGreaterThan(width)
    expect(getLabelledGapWidth('7 weeks', 1.5, 5, 268)).toBeGreaterThan(width)
  })

  it('is null when the label would push the other steps together', () => {
    expect(getLabelledGapWidth('7 weeks', 1, 23, 268)).not.toBeNull()
    expect(getLabelledGapWidth('7 weeks', 1, 25, 268)).toBeNull()
    expect(getLabelledGapWidth('', 1, 5, 268)).toBeNull()
  })
})

describe('getGapLabelPlace', () => {
  // The dots and the bottom are those of "7 weeks" in my-journeys.html.
  it('is centred over the gap like the mockup', () => {
    const { left, width, bottom } = getGapLabelPlace({ x: 150, y: 24 }, { x: 238, y: 24 }, 48)

    expect(left + width / 2).toBe(194)
    expect(bottom).toBe(29)
  })

  it('stays above the higher dot when the gap bends', () => {
    expect(getGapLabelPlace({ x: 150, y: 36 }, { x: 238, y: 12 }, 48).bottom).toBe(41)
  })
})
