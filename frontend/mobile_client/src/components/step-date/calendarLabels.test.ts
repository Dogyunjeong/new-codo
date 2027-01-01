import { describe, expect, it } from 'vitest'
import { formatCalendarMonth, formatFullDay, getWeekdayInitials } from './calendarLabels'

describe('calendar labels', () => {
  it('orders the weekdays by the first one', () => {
    expect(getWeekdayInitials(0, 'en')).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S'])
    expect(getWeekdayInitials(1, 'en')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S'])
  })

  it('names a month and a day in full', () => {
    expect(formatCalendarMonth({ year: 2025, monthIndex: 5 }, 'en')).toBe('June 2025')
    expect(formatFullDay({ year: 2025, monthIndex: 5, dayOfMonth: 2 }, 'en')).toBe(
      'Monday, June 2, 2025'
    )
  })
})
