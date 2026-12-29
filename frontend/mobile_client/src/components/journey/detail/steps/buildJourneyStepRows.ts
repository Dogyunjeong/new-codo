import type { JourneyLineStep } from '@base/shared-types'
import { foldJourneySteps } from '../../../../hooks/journey/detail/foldJourneySteps'
import type { FoldRow, JourneyStepRow, StepRow } from './journeyStepRowTypes'

interface JourneyStepRowsOptions {
  isUnfolded: boolean
  justAddedStepId: string | null
}

const buildStepRow = (step: JourneyLineStep): StepRow => ({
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
  steps: JourneyLineStep[],
  { isUnfolded, justAddedStepId }: JourneyStepRowsOptions,
): JourneyStepRow[] => {
  const mustShowStepIds = [justAddedStepId].filter((stepId) => stepId !== null)
  const { canFold, firstSteps, lastSteps } = foldJourneySteps(steps, {
    isUnfolded,
    mustShowStepIds,
  })

  if (!canFold) {
    return firstSteps.map(buildStepRow)
  }

  // While unfolded the steps are not in `hiddenSteps`, but the row still says how many there are.
  const { hiddenSteps } = foldJourneySteps(steps, { isUnfolded: false, mustShowStepIds })

  return [
    ...firstSteps.map(buildStepRow),
    buildFoldRow(hiddenSteps.length, isUnfolded),
    ...lastSteps.map(buildStepRow),
  ]
}
