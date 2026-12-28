import { describe, expect, it } from 'vitest'
import { getDotDashes, getDottedLine } from './dottedLine'

describe('getDottedLine', () => {
  it('starts at 4 with a dot every 8, like the mockups', () => {
    expect(getDottedLine(120)).toEqual({ startY: 4, spacing: 8 })
  })

  it.each([20, 28, 44, 52.5, 116, 333.33])(
    'ends half a space from a dot in a row of %s high',
    (height) => {
      const { startY, spacing } = getDottedLine(height)
      const spacesCount = height / spacing

      expect(startY).toBe(spacing / 2)
      expect(spacesCount).toBeCloseTo(Math.round(spacesCount))
      expect(Math.abs(spacing - 8)).toBeLessThan(1.5)
    },
  )

  it('has one dot in a very low row', () => {
    expect(getDottedLine(3)).toEqual({ startY: 1.5, spacing: 3 })
  })
})

describe('getDotDashes', () => {
  it('repeats at the spacing of the dots', () => {
    const [dotLength, gapLength] = getDotDashes(8)

    expect(dotLength).toBeGreaterThan(0)
    expect(dotLength + gapLength).toBeCloseTo(8)
  })

  it('never has a negative gap', () => {
    expect(getDotDashes(0)[1]).toBe(0)
  })
})
