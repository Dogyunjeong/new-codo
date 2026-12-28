import { createInstance } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getNextStepQuestion } from './getNextStepQuestion'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()
const { t } = i18n

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2025, 5, 20, 12))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('getNextStepQuestion', () => {
  it('asks what happened next within two weeks', () => {
    expect(getNextStepQuestion(new Date(2025, 5, 7), t)).toBe('What happened next?')
    expect(getNextStepQuestion(null, t)).toBe('What happened next?')
  })

  it('asks what happened since after two weeks', () => {
    expect(getNextStepQuestion(new Date(2025, 5, 6), t)).toBe('What happened since?')
  })
})
