import type { StepWithOutcome } from '@base/shared-types'
import { foldJourneySteps } from './foldJourneySteps'
import type { FoldRow, JourneyStepRow, StepRow } from './journeyStepRowTypes'

interface JourneyStepRowsOptions {
  isUnfolded: boolean
  justAddedStepId: string | null
}

const buildStepRow = (step: StepWithOutcome): StepRow => ({
  kind: 'step',
  key: `step-${step.id}`,
  step,
})

const buildFoldRow = (foldedStepsCount: number, isUnfolded: boolean): FoldRow => ({
  kind: 'fold',
  key: 'fold',
  foldedStepsCount,
  isUnfolded,
})

/** The cards of a journey, from the first step down, with the middle of a long one folded. */
export const buildJourneyStepRows = (
  steps: StepWithOutcome[],
  { isUnfolded, justAddedStepId }: JourneyStepRowsOptions,
): JourneyStepRow[] => {
  const foldedJourney = foldJourneySteps(steps, justAddedStepId)

  if (!foldedJourney) {
    return steps.map(buildStepRow)
  }

  const { firstSteps, foldedSteps, lastSteps } = foldedJourney
  const unfoldedSteps = isUnfolded ? foldedSteps : []

  return [
    ...firstSteps.map(buildStepRow),
    buildFoldRow(foldedSteps.length, isUnfolded),
    ...unfoldedSteps.map(buildStepRow),
    ...lastSteps.map(buildStepRow),
  ]
}
