import { describe, expect, it } from 'vitest'
import { getLinePosition, LINE_POSITION_X } from './linePositions'

describe('getLinePosition', () => {
  it('bends left for a down moment, right for an up moment and stays in the middle otherwise', () => {
    expect(getLinePosition('down')).toBe('left')
    expect(getLinePosition('up')).toBe('right')
    expect(getLinePosition(null)).toBe('middle')
  })

  it('has the distances of the mockups', () => {
    expect(LINE_POSITION_X).toEqual({ left: 20, middle: 32, right: 44 })
  })
})
