import { afterEach, describe, expect, it, vi } from 'vitest'
import { addMonths, arrangeDaysInWeeks, getBegunDaysOfMonth, isMonthBefore } from './calendarMonth'

const june2025 = { year: 2025, monthIndex: 5 }
const today = { ...june2025, dayOfMonth: 6 }

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('addMonths', () => {
  it('crosses the turn of the year in both directions', () => {
    expect(addMonths({ year: 2025, monthIndex: 0 }, -1)).toEqual({ year: 2024, monthIndex: 11 })
    expect(addMonths({ year: 2024, monthIndex: 11 }, 1)).toEqual({ year: 2025, monthIndex: 0 })
  })
})

describe('isMonthBefore', () => {
  it('compares the year before the month', () => {
    expect(isMonthBefore({ year: 2024, monthIndex: 11 }, june2025)).toBe(true)
    expect(isMonthBefore(june2025, june2025)).toBe(false)
    expect(isMonthBefore({ year: 2026, monthIndex: 0 }, june2025)).toBe(false)
  })
})

describe('getBegunDaysOfMonth', () => {
  it('ends with today in this month', () => {
    expect(getBegunDaysOfMonth(june2025, today)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('has every day of an earlier month, leap days included', () => {
    expect(getBegunDaysOfMonth({ year: 2025, monthIndex: 4 }, today)).toHaveLength(31)
    expect(getBegunDaysOfMonth({ year: 2024, monthIndex: 1 }, today)).toHaveLength(29)
    expect(getBegunDaysOfMonth({ year: 2025, monthIndex: 1 }, today)).toHaveLength(28)
  })

  it('is empty for a month that has not begun', () => {
    expect(getBegunDaysOfMonth({ year: 2025, monthIndex: 6 }, today)).toEqual([])
  })
})

describe('arrangeDaysInWeeks', () => {
  it('starts on the first day of the week', () => {
    // June 1, 2025 is a Sunday.
    expect(arrangeDaysInWeeks(june2025, [1, 2, 3], 0)).toEqual([[1, 2, 3, null, null, null, null]])
    expect(arrangeDaysInWeeks(june2025, [1, 2, 3], 1)).toEqual([
      [null, null, null, null, null, null, 1],
      [2, 3, null, null, null, null, null],
    ])
  })

  it('has each day once in a month when the clocks change', () => {
    vi.stubEnv('TZ', 'America/New_York')
    const march2025 = { year: 2025, monthIndex: 2 }
    const days = getBegunDaysOfMonth(march2025, today)
    const weeks = arrangeDaysInWeeks(march2025, days, 0)

    expect(weeks).toHaveLength(6)
    expect(weeks.flat().filter((dayOfMonth) => dayOfMonth !== null)).toEqual(days)
    // March 9, 2025, when the clocks go forward, is a Sunday.
    expect(weeks[2][0]).toBe(9)
  })
})
