import { createInstance } from 'i18next';
import { englishTranslations } from '../../../../src/i18n/locales/en';

const i18n = createInstance({
  lng: 'en',
  initAsync: false,
  resources: { en: { translation: englishTranslations } },
  interpolation: { escapeValue: false },
});
void i18n.init();

/** The app's own English text, so a changed wording does not break a test. */
export const t = i18n.t;
