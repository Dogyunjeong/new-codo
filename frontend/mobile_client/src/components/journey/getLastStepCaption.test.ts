import type { JourneyLineStep } from '@base/shared-types'
import { createInstance } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getLastStepCaption } from './getLastStepCaption'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()

const NOW = new Date(2026, 4, 20, 12)

const getCaptionOfStep = (happenedAt: Date, createdAt = happenedAt) =>
  getLastStepCaption({ lastStep: { happenedAt, createdAt } as JourneyLineStep }, i18n.t, 'en')

describe('getLastStepCaption', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('tells the time as the step itself does', () => {
    expect(getCaptionOfStep(NOW)).toBe('Last step: Just now')
    expect(getCaptionOfStep(new Date(2026, 4, 20, 10))).toBe('Last step: 2h ago')
    expect(getCaptionOfStep(new Date(2026, 4, 14, 23))).toBe('Last step: 5d ago')
  })

  it('gives the date once a week has passed', () => {
    expect(getCaptionOfStep(new Date(2026, 4, 6, 12))).toBe('Last step: May 6, 2026')
  })

  it('gives the day that the author picked', () => {
    expect(getCaptionOfStep(new Date(2026, 4, 19, 12), NOW)).toBe('Last step: May 19, 2026')
  })

  it('says that a journey has no steps', () => {
    expect(getLastStepCaption({ lastStep: null }, i18n.t, 'en')).toBe('No steps yet')
  })
})
