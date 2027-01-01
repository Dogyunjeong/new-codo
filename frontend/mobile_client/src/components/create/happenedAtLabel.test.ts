import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getHappenedAtLabel } from './happenedAtLabel'

const getLabel = (happenedAt: Date | null) =>
  getHappenedAtLabel({ happenedAt, todayLabel: 'Today', language: 'en' })

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2025, 5, 4, 9, 30))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getHappenedAtLabel', () => {
  it('says today when no date was chosen', () => {
    expect(getLabel(null)).toBe('Today')
  })

  it('says today for any time of the current day', () => {
    expect(getLabel(new Date(2025, 5, 4, 0, 0))).toBe('Today')
    expect(getLabel(new Date(2025, 5, 4, 23, 59))).toBe('Today')
  })

  it('writes out another day', () => {
    expect(getLabel(new Date(2025, 5, 3, 23, 59))).toBe('June 3, 2025')
  })

  it('writes out the same day of another year', () => {
    expect(getLabel(new Date(2024, 5, 4, 9, 30))).toBe('June 4, 2024')
  })
})
