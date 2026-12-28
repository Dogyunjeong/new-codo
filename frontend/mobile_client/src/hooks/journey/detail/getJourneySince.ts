import type { JourneySummary, StepDetails } from '@base/shared-types'

/** The day a journey began. Its first step can be older: people add steps from before they joined. */
export const getJourneySince = (
  { createdAt }: Pick<JourneySummary, 'createdAt'>,
  steps: Pick<StepDetails, 'happenedAt'>[],
): Date =>
  steps.reduce(
    (earliest, { happenedAt }) => (happenedAt < earliest ? happenedAt : earliest),
    createdAt,
  )
