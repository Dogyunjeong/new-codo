import { PARTNER_APPS } from '@base/shared-types'
import { createInstance } from 'i18next'
import { describe, expect, it } from 'vitest'
import { englishTranslations } from '../../i18n/locales/en'
import { ALL_LANGUAGES, getLanguageLabel, getPartnerAppEmptyTitle } from './partnerAppTexts'

const i18n = createInstance()
i18n.init({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
})
const { t } = i18n

describe('getLanguageLabel', () => {
  it('names a language, and all of them', () => {
    expect(getLanguageLabel('ko', t)).toBe('Korean')
    expect(getLanguageLabel(ALL_LANGUAGES, t)).toBe('All')
  })

  it.each(['pt-BR', 'xx'])('shows the code of "%s", which has no translation', (language) => {
    expect(getLanguageLabel(language, t)).toBe(language)
  })

  it('has a name for every language of the partner apps', () => {
    const languages = Object.values(PARTNER_APPS).flatMap((app) => app.learningLanguages)

    expect(languages.filter((language) => getLanguageLabel(language, t) === language)).toEqual([])
  })
})

describe('getPartnerAppEmptyTitle', () => {
  it('names the app, and the language when one is chosen', () => {
    expect(getPartnerAppEmptyTitle('woojoolearn', ALL_LANGUAGES, t)).toBe(
      'No steps from Woojoolearn yet',
    )
    expect(getPartnerAppEmptyTitle('woojoolearn', 'ko', t)).toBe(
      'No Korean steps from Woojoolearn yet',
    )
  })
})
