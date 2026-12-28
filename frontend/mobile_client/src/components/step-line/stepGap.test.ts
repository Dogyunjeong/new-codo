import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getStepGapText } from './stepGap'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

const START = new Date(2025, 3, 22, 20)
const daysAfterStart = (days: number) => new Date(2025, 3, 22 + days, 8)

describe('getStepGapText', () => {
  it.each([
    { days: 0, text: 'Later that day' },
    { days: 1, text: 'The next day' },
    { days: 9, text: '9 days later' },
    { days: 13, text: '13 days later' },
    { days: 14, text: '2 weeks later' },
    { days: 21, text: '3 weeks later' },
    { days: 59, text: '8 weeks later' },
    { days: 60, text: '2 months later' },
    { days: 146, text: '5 months later' },
    { days: 365, text: '12 months later' },
    { days: 1100, text: '3 years later' },
  ])('says "$text" after $days days', ({ days, text }) => {
    expect(getStepGapText(START, daysAfterStart(days), t)).toBe(text)
  })

  it('says nothing when a date is missing or invalid', () => {
    expect(getStepGapText(null, START, t)).toBeNull()
    expect(getStepGapText(START, undefined, t)).toBeNull()
    expect(getStepGapText(START, new Date(Number.NaN), t)).toBeNull()
  })
})
