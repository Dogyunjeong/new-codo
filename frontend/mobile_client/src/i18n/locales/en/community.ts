export const community = {
  /** Above the row in Discover */
  sectionTitle: 'Communities',
  names: {
    'language-learning': 'Language learning',
    game: 'Game',
  },
  descriptions: {
    'language-learning': 'Learn a language, one step at a time.',
    game: 'Share the steps you take in the games you play.',
  },
  openHint: 'Opens the community',
  appsTitle: 'Apps',
  stepsTitle: 'Recent Steps',
  empty: {
    title: 'No steps in {{community}} yet',
    message: 'Start a journey in this community, and its public steps show up here.',
    action: 'New Journey',
  },
  errorTitle: 'Couldn’t load this community',
  refreshFailed: 'Couldn’t refresh this community',
  notFound: {
    screenTitle: 'Community',
    title: 'This community doesn’t exist',
    message: 'The link may be wrong or out of date.',
  },
} as const
