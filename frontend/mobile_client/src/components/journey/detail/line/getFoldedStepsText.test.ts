import type { JourneyLineStep } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'
import { getFoldedStepsText } from './getFoldedStepsText'

const t = ((key: string, values: Record<string, unknown>) =>
  `${key.replace('journey.detail.foldedSteps.', '')}(${Object.values(values).join(', ')})`) as unknown as TFunction

const getText = (...dates: string[]) =>
  getFoldedStepsText(
    dates.map((date) => ({ happenedAt: new Date(`${date}T09:00:00`) }) as JourneyLineStep),
    t
  )

describe('getFoldedStepsText', () => {
  it.each([
    ['2026-03-13', 'moreSteps(2, duration.days(12))'],
    ['2026-03-15', 'moreSteps(2, duration.weeks(2))'],
    ['2026-06-01', 'moreSteps(2, duration.months(3))'],
    ['2029-03-01', 'moreSteps(2, duration.years(3))'],
  ])('says how long the hidden steps took until %s', (lastDate, expectedText) => {
    expect(getText('2026-03-01', lastDate)).toBe(expectedText)
  })

  it('counts from the first to the last hidden step', () => {
    expect(getText('2026-03-01', '2026-03-02', '2026-03-05')).toBe('moreSteps(3, duration.days(4))')
  })

  it('has no length when the steps were on one day', () => {
    expect(getText('2026-03-01', '2026-03-01')).toBe('moreStepsOnOneDay(2)')
  })
})
