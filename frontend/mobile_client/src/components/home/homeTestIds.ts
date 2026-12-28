export const homeTestIds = {
  ownJourney: {
    section: 'home-own-journey',
    loading: 'home-own-journey-loading',
    title: 'home-own-journey-title',
    lastStep: 'home-own-last-step',
    relatedPeople: 'home-own-related-people',
    nextStep: 'home-own-next-step',
    startJourneyButton: 'home-start-journey',
    tryAgainButton: 'home-own-journey-try-again',
  },
  story: {
    journeyTitle: (stepId: string) => `home-story-journey-${stepId}`,
    previousStep: (stepId: string) => `home-story-previous-step-${stepId}`,
    inspiredBy: (stepId: string) => `home-story-inspired-by-${stepId}`,
    relatedPeople: (stepId: string) => `home-story-related-people-${stepId}`,
  },
} as const
