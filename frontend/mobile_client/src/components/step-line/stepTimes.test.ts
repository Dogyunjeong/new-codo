import { createInstance } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { formatStepTime, getEntryTime, getStepBeforeText, getYourLastStepText } from './stepTimes'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

const NOW = new Date(2025, 5, 6, 12)

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

const sharedAtOnce = (date: Date) => ({ date, sharedAt: date })
/** Saved at midday of the picked day, and shared the next morning */
const backDated = { date: new Date(2025, 5, 5, 12), sharedAt: new Date(2025, 5, 6, 9) }

describe('formatStepTime', () => {
  it('is relative within a week and a full date after it', () => {
    expect(formatStepTime(sharedAtOnce(new Date(2025, 5, 6, 8)), t, 'en')).toBe('4h ago')
    expect(formatStepTime(sharedAtOnce(new Date(2025, 3, 19)), t, 'en')).toBe('April 19, 2025')
  })

  it('is the picked day for a back-dated step', () => {
    expect(formatStepTime(backDated, t, 'en')).toBe('June 5, 2025')
  })
})

describe('getEntryTime', () => {
  it('shows the year only when asked to', () => {
    const dates = sharedAtOnce(new Date(2025, 4, 14))

    expect(getEntryTime(dates, false, t, 'en')).toEqual({ day: 'May 14', recentTime: null })
    expect(getEntryTime(dates, true, t, 'en')).toEqual({ day: 'May 14, 2025', recentTime: null })
  })

  it('adds how long ago a step from today was', () => {
    expect(getEntryTime(sharedAtOnce(new Date(2025, 5, 6, 10)), false, t, 'en')).toEqual({
      day: 'June 6',
      recentTime: '2h ago',
    })
  })

  it('has no date for a step that was just added', () => {
    expect(getEntryTime(sharedAtOnce(NOW), false, t, 'en')).toEqual({
      day: 'Just now',
      recentTime: null,
    })
  })

  it('has only the picked day for a back-dated step', () => {
    const lessThanADayAgo = { date: new Date(2025, 5, 5, 12, 30), sharedAt: NOW }

    expect(getEntryTime(lessThanADayAgo, false, t, 'en')).toEqual({
      day: 'June 5',
      recentTime: null,
    })
  })
})

describe('getYourLastStepText', () => {
  it.each([
    { date: new Date(2025, 5, 6, 1), text: 'Your last step, today' },
    { date: new Date(2025, 5, 5, 23), text: 'Your last step, yesterday' },
    { date: new Date(2025, 5, 4), text: 'Your last step, 2 days ago' },
    { date: new Date(2025, 2, 8), text: 'Your last step, March 8, 2025' },
  ])('says "$text"', ({ date, text }) => {
    expect(getYourLastStepText(date, t, 'en')).toBe(text)
  })
})

describe('getStepBeforeText', () => {
  it('has the full date, also for a recent step', () => {
    expect(getStepBeforeText(new Date(2025, 5, 1), t, 'en')).toBe('The step before, June 1, 2025')
  })
})
