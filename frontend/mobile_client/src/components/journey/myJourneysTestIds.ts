/** Test ids of the My Journeys tab. */
export const myJourneysTestIds = {
  screen: 'my-journeys-screen',
  newJourneyButton: 'my-journeys-new-journey-button',
  journeyCard: (journeyId: string) => `my-journeys-card-${journeyId}`,
  addStepButton: (journeyId: string) => `my-journeys-add-step-${journeyId}`,
  latestAnswer: (journeyId: string) => `my-journeys-answer-${journeyId}`,
  loading: 'my-journeys-loading',
  empty: 'my-journeys-empty',
  error: 'my-journeys-error',
} as const
