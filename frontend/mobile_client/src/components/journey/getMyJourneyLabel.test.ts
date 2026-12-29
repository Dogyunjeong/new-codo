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

describe('getMyJourneyLabel', () => {
  it('reads everything the top of the card shows', () => {
    const label = getMyJourneyLabel(
      { title: 'Running again', isPrivate: false, activity: 'active', stepsCount: 3 },
      'Last step today',
      i18n.t,
    )

    expect(label).toBe('Running again, Active, Last step today')
  })

  it('says that a journey is private', () => {
    const label = getMyJourneyLabel(
      { title: 'Just for me', isPrivate: true, activity: 'ongoing', stepsCount: 0 },
      'No steps yet',
      i18n.t,
    )

    expect(label).toBe('Just for me, Only you can see it, No steps yet')
  })
})
