import type { AuthorDetails, JourneyLineStep } from '@base/shared-types'
import { createInstance } from 'i18next'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getMyJourneyTexts } from './getMyJourneyTexts'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()

const NOW = new Date(2026, 4, 20, 12)

const emma: AuthorDetails = { userId: 'emma', displayName: 'Emma', username: 'emma' }

const buildLastStep = (changes: Partial<JourneyLineStep> = {}) =>
  ({
    content: 'Ran to the bridge',
    photoUrls: [],
    happenedAt: NOW,
    likedBy: [],
    likesCount: 0,
    commentsCount: 0,
    ...changes,
  }) as unknown as JourneyLineStep

const getTexts = (lastStep: JourneyLineStep | null) =>
  getMyJourneyTexts({ lastStep }, i18n.t, 'en')

const getCaptionOfStepOn = (happenedAt: Date) =>
  getTexts(buildLastStep({ happenedAt })).lastStepCaption

describe('getMyJourneyTexts', () => {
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

  it('shows the words of the last step', () => {
    expect(getTexts(buildLastStep()).words).toBe('Ran to the bridge')
  })

  it('has words for a step with only a photo', () => {
    const { words } = getTexts(
      buildLastStep({ content: '', photoUrls: ['https://example.com/bridge.jpg'] }),
    )

    expect(words).toBe(i18n.t('common.stepLine.photoStep'))
  })

  it('tells who is with the user', () => {
    const { news } = getTexts(
      buildLastStep({ likedBy: [emma], likesCount: 22, commentsCount: 6 }),
    )

    expect(news).toBe('Emma and 21 others are with you, 6 comments')
  })

  it('has no news when nobody has answered', () => {
    expect(getTexts(buildLastStep()).news).toBeNull()
  })

  it('asks for the starting point of a journey without steps', () => {
    expect(getTexts(null)).toEqual({
      lastStepCaption: 'No steps yet',
      words: 'Where are you starting from?',
      news: null,
    })
  })
})
