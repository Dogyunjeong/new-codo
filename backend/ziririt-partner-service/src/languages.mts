const englishNames = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' });

/** 'mul' stands for several languages and 'zxx' for none. */
const NOT_ONE_LANGUAGE = ['mul', 'zxx'];

/** In English. Undefined for the code of a language that does not exist. */
export const getLanguageName = (languageCode: string): string | undefined =>
  englishNames.of(languageCode);

/** The one way to write a language code: 'pt-br' becomes 'pt-BR'. Null when it is not one. */
export const normalizeLanguageCode = (text: string): string | null => {
  try {
    const [languageCode] = Intl.getCanonicalLocales(text);
    const isLanguage = getLanguageName(languageCode) && !NOT_ONE_LANGUAGE.includes(languageCode);

    return isLanguage ? languageCode : null;
  } catch {
    // Both throw a RangeError for text that is not written like a language code.
    return null;
  }
};
