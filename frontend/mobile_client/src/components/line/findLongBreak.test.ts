import { describe, expect, it } from 'vitest'
import { findLongBreak } from './findLongBreak'

const getDatesOnDays = (days: number[]) => days.map((day) => new Date(Date.UTC(2025, 0, day + 1)))

describe('findLongBreak', () => {
  it('finds the gap that is at least twice as long as any other', () => {
    expect(findLongBreak(getDatesOnDays([0, 4, 10, 59, 81]))).toEqual({ index: 2, days: 49 })
  })

  it('finds nothing when another gap is nearly as long', () => {
    expect(findLongBreak(getDatesOnDays([0, 49, 79]))).toBeNull()
  })

  it('finds nothing when every gap is shorter than a month', () => {
    expect(findLongBreak(getDatesOnDays([0, 1, 2, 22]))).toBeNull()
  })

  it('finds the only gap between two steps', () => {
    expect(findLongBreak(getDatesOnDays([0, 30]))).toEqual({ index: 0, days: 30 })
  })

  it('finds nothing without two steps', () => {
    expect(findLongBreak([])).toBeNull()
    expect(findLongBreak(getDatesOnDays([0]))).toBeNull()
  })
})
