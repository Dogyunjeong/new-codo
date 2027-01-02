export const partnerApp = {
  names: {
    woojoolearn: 'Woojoolearn',
  },
  openHint: 'Opens the app’s page',
  /** Before the link to the community the app belongs to */
  communityLabel: 'Community',
  languagesLabel: 'Language',
  allLanguages: 'All',
  languages: {
    ko: 'Korean',
    en: 'English',
    de: 'German',
    ru: 'Russian',
    fr: 'French',
    id: 'Indonesian',
    ms: 'Malay',
    hi: 'Hindi',
    vi: 'Vietnamese',
  },
  /** Only for screen readers, after a language is chosen */
  loadedLanguage: 'Showing {{language}}',
  stepsTitle: 'Recent Steps',
  empty: {
    title: 'No steps from {{app}} yet',
    titleForLanguage: 'No {{language}} steps from {{app}} yet',
    message: 'Steps that people share from {{app}} show up here.',
  },
  errorTitle: 'Couldn’t load this app’s steps',
  refreshFailed: 'Couldn’t refresh this app’s steps',
  notFound: {
    screenTitle: 'App',
    title: 'This app isn’t in {{appName}}',
    message: 'The link may be wrong or out of date.',
  },
} as const
