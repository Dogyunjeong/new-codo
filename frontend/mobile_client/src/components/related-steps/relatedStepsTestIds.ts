/** The related steps sheet's testIDs, for the components and their browser tests. */
export const relatedStepsTestIds = {
  sheet: 'related-steps-sheet',
  step: (stepId: string) => `related-steps-step-${stepId}`,
} as const
