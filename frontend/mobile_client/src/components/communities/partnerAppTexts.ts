import type { PostSource } from '@base/shared-types'
import type { TFunction } from 'i18next'
import type { partnerApp } from '../../i18n/locales/en/partnerApp'

export const ALL_LANGUAGES = 'all'

type TranslatedLanguage = keyof typeof partnerApp.languages

/** "Korean" for 'ko', "All" for all of them, and the code itself for a language without a translation. */
export const getLanguageLabel = (language: string, t: TFunction): string => {
  if (language === ALL_LANGUAGES) {
    return t('partnerApp.allLanguages')
  }

  return t(`partnerApp.languages.${language as TranslatedLanguage}`, { defaultValue: language })
}

export const getPartnerAppEmptyTitle = (
  source: PostSource,
  language: string,
  t: TFunction,
): string => {
  const app = t(`partnerApp.names.${source}`)

  if (language === ALL_LANGUAGES) {
    return t('partnerApp.empty.title', { app })
  }

  return t('partnerApp.empty.titleForLanguage', { app, language: getLanguageLabel(language, t) })
}
