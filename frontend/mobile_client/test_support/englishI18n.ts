import { createInstance } from 'i18next'
import { englishTranslations } from '../src/i18n/locales/en'

/** The app's English texts, for tests of code that builds a sentence. */
export const englishI18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
})
englishI18n.init()
