import { describe, expect, it } from 'vitest'
import { getChosenStepDate } from './getChosenStepDate'

const now = new Date(2025, 5, 6, 9, 41)
const currentDate = new Date(2025, 5, 2, 23, 15)

describe('getChosenStepDate', () => {
  it('keeps the time when the day stays the same', () => {
    const chosenDay = { year: 2025, monthIndex: 5, dayOfMonth: 2 }

    expect(getChosenStepDate({ chosenDay, currentDate, now })).toBe(currentDate)
  })

  it('is never in the future for today', () => {
    const chosenDay = { year: 2025, monthIndex: 5, dayOfMonth: 6 }

    expect(getChosenStepDate({ chosenDay, currentDate, now })).toBe(now)
  })

  it('is noon on an earlier day', () => {
    const chosenDay = { year: 2025, monthIndex: 4, dayOfMonth: 30 }

    expect(getChosenStepDate({ chosenDay, currentDate, now })).toEqual(new Date(2025, 4, 30, 12))
  })
})
