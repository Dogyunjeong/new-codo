import { describe, expect, it } from 'vitest'
import { getFirstWeekday } from './firstWeekday'

describe('getFirstWeekday', () => {
  it.each([
    ['en', 0],
    ['en-US', 0],
    ['en-GB', 1],
    ['ko-KR', 0],
    ['de', 1],
    ['fr-FR', 1],
    ['ar', 6],
  ])('starts a week in %s on weekday %i', (language, firstWeekday) => {
    expect(getFirstWeekday(language)).toBe(firstWeekday)
  })
})
