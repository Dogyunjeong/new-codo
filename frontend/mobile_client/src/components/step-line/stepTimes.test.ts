import { createInstance } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { formatDayThisYear, formatStepTime } from './stepTimes'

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

describe('formatDayThisYear', () => {
  it('has the year only for a day in another one', () => {
    expect(formatDayThisYear(new Date(2025, 4, 14), 'en')).toBe('May 14')
    expect(formatDayThisYear(new Date(2024, 4, 14), 'en')).toBe('May 14, 2024')
  })
})
