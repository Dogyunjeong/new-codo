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

const getCaptionOfStepOn = (happenedAt: Date) =>
  getLastStepCaption({ lastStep: { happenedAt } as JourneyLineStep }, i18n.t, 'en')

describe('getLastStepCaption', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts calendar days since the last step', () => {
    expect(getCaptionOfStepOn(new Date(2026, 4, 20, 1))).toBe('Last step today')
    expect(getCaptionOfStepOn(new Date(2026, 4, 19, 23))).toBe('Last step yesterday')
    expect(getCaptionOfStepOn(new Date(2026, 4, 18, 23))).toBe('Last step 2 days ago')
    expect(getCaptionOfStepOn(new Date(2026, 4, 7, 12))).toBe('Last step 13 days ago')
  })

  it('leaves out the length of a longer break and gives the date', () => {
    const caption = getCaptionOfStepOn(new Date(2026, 4, 6, 12))

    expect(caption).toMatch(/^Last step .*May/)
    expect(caption).not.toContain('ago')
  })

  it('says that a journey has no steps', () => {
    expect(getLastStepCaption({ lastStep: null }, i18n.t, 'en')).toBe('No steps yet')
  })
})
