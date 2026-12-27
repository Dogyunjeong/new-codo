/** Search opens on top of Discover, which stays mounted, so each screen has its own ids. */
type DiscoverSurface = 'discover' | 'search'

const getRowTestIds = (surface: DiscoverSurface) => ({
  journey: (journeyId: string) => `${surface}-journey-${journeyId}`,
  person: (userId: string) => `${surface}-person-${userId}`,
  followButton: (userId: string) => `${surface}-follow-button-${userId}`,
  step: (stepId: string) => `${surface}-step-${stepId}`,
})

export const discoverTestIds = {
  ...getRowTestIds('discover'),
  content: 'discover-content',
  searchButton: 'discover-search-button',
  categoryPill: (category: string) => `discover-category-${category}`,
  emptyState: 'discover-empty-state',
  moreStepsLoading: 'discover-more-steps-loading',
  moreStepsRetryButton: 'discover-more-steps-retry-button',
}

export const searchTestIds = {
  ...getRowTestIds('search'),
  input: 'search-input',
  clearButton: 'search-clear-button',
  cancelButton: 'search-cancel-button',
  tab: (tab: string) => `search-tab-${tab}`,
  categoryPill: (category: string) => `search-category-${category}`,
  startState: 'search-start-state',
  emptyState: 'search-empty-state',
}
