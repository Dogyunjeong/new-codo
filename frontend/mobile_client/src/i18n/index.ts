import i18next, { use as addPlugin } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { englishTranslations } from './locales/en'

addPlugin(initReactI18next).init({
  lng: 'en',
  fallbackLng: 'en',
  // The texts are bundled, so the first render must already have them.
  initAsync: false,
  resources: {
    en: { translation: englishTranslations },
  },
  // React already escapes what it renders.
  interpolation: { escapeValue: false },
})

export { i18next }
