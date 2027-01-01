const SUNDAY = 0
const MONDAY = 1
const SATURDAY = 6

const SUNDAY_LANGUAGES = ['en', 'he', 'hi', 'id', 'ja', 'ko', 'pt', 'th']
const SATURDAY_LANGUAGES = ['ar', 'fa']
/** English-speaking places that start the week on Monday, unlike the United States */
const MONDAY_LOCALES = ['en-AU', 'en-GB', 'en-IE', 'en-NZ']

/**
 * The weekday a calendar in this language starts with, as `Date.getDay()` counts them.
 * Hermes, the engine on phones, has no `Intl.Locale` to ask.
 */
export const getFirstWeekday = (language: string): number => {
  const [languageCode] = language.split('-')

  if (MONDAY_LOCALES.includes(language)) {
    return MONDAY
  }

  if (SUNDAY_LANGUAGES.includes(languageCode)) {
    return SUNDAY
  }

  if (SATURDAY_LANGUAGES.includes(languageCode)) {
    return SATURDAY
  }

  return MONDAY
}
