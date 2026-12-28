import type { JourneyLineStep } from '@base/shared-types'
import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { getMyJourneyLabel } from './getMyJourneyLabel'

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
i18n.init()

const texts = { lastStepCaption: 'Last step today', words: 'Ran to the bridge', news: null }

describe('getMyJourneyLabel', () => {
  it('reads everything the section shows', () => {
    const label = getMyJourneyLabel(
      {
        title: 'Running again',
        isPrivate: false,
        activity: 'active',
        stepsCount: 3,
        lastStep: { isPrivate: false } as JourneyLineStep,
      },
      { ...texts, news: 'Sam is with you' },
      i18n.t,
    )

    expect(label).toBe('Running again, Active, Last step today, Ran to the bridge, Sam is with you')
  })

  it('says that a journey is private', () => {
    const label = getMyJourneyLabel(
      { title: 'Just for me', isPrivate: true, activity: 'ongoing', stepsCount: 0, lastStep: null },
      { lastStepCaption: 'No steps yet', words: 'Where are you starting from?', news: null },
      i18n.t,
    )

    expect(label).toBe(
      'Just for me, Only you can see it, No steps yet, Where are you starting from?',
    )
  })

  it('says that the last step is private, beside its date', () => {
    const label = getMyJourneyLabel(
      {
        title: 'Running again',
        isPrivate: false,
        activity: 'ongoing',
        stepsCount: 3,
        lastStep: { isPrivate: true } as JourneyLineStep,
      },
      texts,
      i18n.t,
    )

    expect(label).toBe(
      'Running again, Ongoing, Last step today, Only you can see it, Ran to the bridge',
    )
  })
})
