import 'i18next'
import type { englishTranslations } from './locales/en'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: {
      translation: typeof englishTranslations
    }
  }
}
