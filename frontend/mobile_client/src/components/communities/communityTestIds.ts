export const communityTestIds = {
  /** A card in Discover */
  communityCard: (communityId: string) => `discover-community-${communityId}`,
  screen: 'community-screen',
  /** An app of a community, on its page */
  appRow: (source: string) => `community-app-${source}`,
  step: (stepId: string) => `community-step-${stepId}`,
  steps: 'community-steps',
  emptyState: 'community-empty-state',
  notFound: 'community-not-found',
}

export const partnerAppTestIds = {
  screen: 'partner-app-screen',
  communityLink: 'partner-app-community-link',
  /** 'all', or a language such as 'ko' */
  languagePill: (language: string) => `partner-app-language-${language}`,
  step: (stepId: string) => `partner-app-step-${stepId}`,
  steps: 'partner-app-steps',
  emptyState: 'partner-app-empty-state',
  notFound: 'partner-app-not-found',
  /** "from Woojoolearn" on the step page */
  stepSourceLink: 'step-source-link',
}
