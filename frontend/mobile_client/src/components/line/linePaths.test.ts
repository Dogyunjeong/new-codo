import { describe, expect, it } from 'vitest'
import { getBendPath, getQuietCurve } from './linePaths'

// The expected paths are copied from home.html, journey.html and new-step.html in mobile_client_designs/purpose.
describe('getBendPath', () => {
  it('bends like the mockups', () => {
    expect(getBendPath('right', 'middle')).toBe('M44 0 C44 50 32 50 32 100')
    expect(getBendPath('left', 'right')).toBe('M20 0 C20 50 44 50 44 100')
    expect(getBendPath('middle', 'left')).toBe('M32 0 C32 50 20 50 20 100')
  })

  it('runs straight when the position stays the same', () => {
    expect(getBendPath('middle', 'middle')).toBe('M32 0 C32 50 32 50 32 100')
  })
})

describe('getQuietCurve', () => {
  it('flows into the line from the right', () => {
    expect(getQuietCurve('joins', 'right', true).path).toBe('M64 22 H60 Q44 22 44 40')
    expect(getQuietCurve('joins', 'middle', true).path).toBe('M64 22 H48 Q32 22 32 40')
  })

  it('runs on to the next row when the line only starts there', () => {
    expect(getQuietCurve('joins', 'left', false).path).toBe('M64 22 H36 Q20 22 20 44')
  })

  it('leaves the line to the right', () => {
    expect(getQuietCurve('branches', 'right', true).path).toBe('M44 4 Q44 26 60 26 H64')
    expect(getQuietCurve('branches', 'left', true).path).toBe('M20 4 Q20 26 36 26 H64')
    expect(getQuietCurve('branches', 'middle', true).path).toBe('M32 4 Q32 26 48 26 H64')
  })
})
