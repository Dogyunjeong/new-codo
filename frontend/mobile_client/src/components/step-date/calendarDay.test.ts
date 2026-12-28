import { afterEach, describe, expect, it, vi } from 'vitest'
import { isSameCalendarDay, toCalendarDay, toLocalNoon } from './calendarDay'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('toCalendarDay', () => {
  it('uses the day of the local time zone', () => {
    const lateEveningInUtc = new Date('2025-06-02T22:30:00Z')

    vi.stubEnv('TZ', 'Asia/Seoul')
    expect(toCalendarDay(lateEveningInUtc)).toEqual({ year: 2025, monthIndex: 5, dayOfMonth: 3 })

    vi.stubEnv('TZ', 'America/Los_Angeles')
    expect(toCalendarDay(lateEveningInUtc)).toEqual({ year: 2025, monthIndex: 5, dayOfMonth: 2 })
  })
})

describe('toLocalNoon', () => {
  it('stays on its day when the clocks change at midnight', () => {
    vi.stubEnv('TZ', 'America/Santiago')
    // Midnight of this day doesn't exist in Chile.
    const day = { year: 2025, monthIndex: 8, dayOfMonth: 7 }

    expect(new Date(2025, 8, 7).getHours()).toBe(1)
    expect(toCalendarDay(toLocalNoon(day))).toEqual(day)
    expect(toLocalNoon(day).getHours()).toBe(12)
  })
})

describe('isSameCalendarDay', () => {
  it('tells apart the same day of another month or year', () => {
    const day = { year: 2025, monthIndex: 5, dayOfMonth: 2 }

    expect(isSameCalendarDay(day, { ...day })).toBe(true)
    expect(isSameCalendarDay(day, { ...day, monthIndex: 4 })).toBe(false)
    expect(isSameCalendarDay(day, { ...day, year: 2024 })).toBe(false)
  })
})
