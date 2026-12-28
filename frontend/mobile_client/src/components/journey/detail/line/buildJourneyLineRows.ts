import { JourneyLineStep } from '@base/shared-types'
import { foldJourneySteps } from '../../../../hooks/journey/detail/foldJourneySteps'
import { getLinePosition, LinePosition } from '../../../line/linePositions'
import { LineExit } from '../../../line/lineRowTypes'
import { hasNamedInspiration, hasNamedRelatedPeople } from './journeyLineNeighbors'
import {
  FoldLineRow,
  GapLineRow,
  InspiredByLineRow,
  JourneyLineRow,
  RelatedPeopleLineRow,
  StepLineRow,
} from './journeyLineRowTypes'

interface JourneyLineOptions {
  isUnfolded: boolean
  justAddedStepId: string | null
  /** Whether something follows the last step, such as the question for the next one */
  isLineContinued: boolean
}

/** The steps right before and after one on the screen. A fold is not a step. */
interface StepNeighbors {
  previousStep: JourneyLineStep | null
  nextStep: JourneyLineStep | null
  /** Where the line goes when no step comes next: to the fold, to what ends the line, or nowhere */
  leavesWithoutNextStep: LineExit
  isLastStep: boolean
}

/** What belongs to no step, such as a fold or the end of the line, stands in the middle. */
const NEUTRAL_POSITION: LinePosition = 'middle'

/** Everything the line shows, from the first step down. Each row leaves to the place of the next. */
export const buildJourneyLineRows = (
  steps: JourneyLineStep[],
  { isUnfolded, justAddedStepId, isLineContinued }: JourneyLineOptions,
): JourneyLineRow[] => {
  const mustShowStepIds = [justAddedStepId].filter((stepId) => stepId !== null)
  const { canFold, firstSteps, lastSteps } = foldJourneySteps(steps, {
    isUnfolded,
    mustShowStepIds,
  })
  const buildRows = (
    shownSteps: JourneyLineStep[],
    previousStep: JourneyLineStep | null,
    leavesAtEnd: LineExit,
  ) =>
    shownSteps.flatMap((step, index) =>
      buildStepRows(
        step,
        {
          previousStep: shownSteps[index - 1] ?? previousStep,
          nextStep: shownSteps[index + 1] ?? null,
          leavesWithoutNextStep: leavesAtEnd,
          isLastStep: step === steps[steps.length - 1],
        },
        justAddedStepId,
      ),
    )
  const leavesLastStep = isLineContinued ? NEUTRAL_POSITION : 'none'

  if (!canFold) {
    return buildRows(firstSteps, null, leavesLastStep)
  }

  // While unfolded the steps are not in `hiddenSteps`, but the row still says how many there are.
  const { hiddenSteps } = foldJourneySteps(steps, { isUnfolded: false, mustShowStepIds })
  const stepBeforeFold = firstSteps[firstSteps.length - 1]
  const stepAboveGap = isUnfolded ? stepBeforeFold : hiddenSteps[hiddenSteps.length - 1]

  return [
    ...buildRows(firstSteps, null, NEUTRAL_POSITION),
    buildFoldRow(hiddenSteps, isUnfolded),
    buildGapRow(stepAboveGap, lastSteps[0], NEUTRAL_POSITION, justAddedStepId),
    ...buildRows(lastSteps, stepBeforeFold, leavesLastStep),
  ]
}

/** A step with the people right above and below it on the line */
const buildStepRows = (
  step: JourneyLineStep,
  neighbors: StepNeighbors,
  justAddedStepId: string | null,
): JourneyLineRow[] => {
  const inspiredByRows = hasNamedInspiration(step)
    ? [buildInspiredByRow(step, neighbors.previousStep === null)]
    : []

  if (!hasNamedRelatedPeople(step)) {
    return [...inspiredByRows, buildStepRow(step, neighbors, justAddedStepId)]
  }

  return [
    ...inspiredByRows,
    buildStepRowAboveRelatedPeople(step, neighbors, justAddedStepId),
    ...buildRelatedPeopleRows(step, neighbors, justAddedStepId),
  ]
}

const buildInspiredByRow = (
  step: JourneyLineStep,
  isBeforeFirstStep: boolean,
): InspiredByLineRow => ({
  kind: 'inspiredBy',
  key: `inspired-by-${step.id}`,
  step,
  position: getLinePosition(step.moment),
  isBeforeFirstStep,
})

const buildStepRow = (
  step: JourneyLineStep,
  { previousStep, nextStep, leavesWithoutNextStep, isLastStep }: StepNeighbors,
  justAddedStepId: string | null,
): StepLineRow => ({
  kind: 'step',
  key: `step-${step.id}`,
  step,
  enters: previousStep || hasNamedInspiration(step) ? 'solid' : 'none',
  leaves: nextStep ? getLinePosition(nextStep.moment) : leavesWithoutNextStep,
  nextStepDate: nextStep?.happenedAt ?? null,
  isYearShown: isYearNew(step, previousStep),
  isLastStep,
  isDrawnIn: step.id === justAddedStepId,
  isDrawnToNext: isJustAdded(nextStep, justAddedStepId),
})

/** Runs straight down, because the people branch off before the line goes to the next step. */
const buildStepRowAboveRelatedPeople = (
  step: JourneyLineStep,
  neighbors: StepNeighbors,
  justAddedStepId: string | null,
): StepLineRow => ({
  ...buildStepRow(step, neighbors, justAddedStepId),
  leaves: getLinePosition(step.moment),
  nextStepDate: null,
  isDrawnToNext: false,
})

const buildRelatedPeopleRows = (
  step: JourneyLineStep,
  { nextStep, leavesWithoutNextStep }: StepNeighbors,
  justAddedStepId: string | null,
): (RelatedPeopleLineRow | GapLineRow)[] => {
  const position = getLinePosition(step.moment)
  const relatedPeopleRow: RelatedPeopleLineRow = {
    kind: 'relatedPeople',
    key: `related-people-${step.id}`,
    step,
    position,
    leaves: leavesWithoutNextStep,
  }

  if (!nextStep) {
    return [relatedPeopleRow]
  }

  return [
    { ...relatedPeopleRow, leaves: position },
    buildGapRow(step, nextStep, position, justAddedStepId),
  ]
}

const buildFoldRow = (foldedSteps: JourneyLineStep[], isUnfolded: boolean): FoldLineRow => ({
  kind: isUnfolded ? 'closeFold' : 'fold',
  key: 'fold',
  foldedSteps,
})

const buildGapRow = (
  earlierStep: JourneyLineStep,
  laterStep: JourneyLineStep,
  position: LinePosition,
  justAddedStepId: string | null,
): GapLineRow => ({
  kind: 'gap',
  key: `gap-before-${laterStep.id}`,
  position,
  leaves: getLinePosition(laterStep.moment),
  earlierDate: earlierStep.happenedAt,
  laterDate: laterStep.happenedAt,
  isDrawnToNext: isJustAdded(laterStep, justAddedStepId),
})

const isJustAdded = (step: JourneyLineStep | null, justAddedStepId: string | null) =>
  step !== null && step.id === justAddedStepId

/** A date needs its year on the first step, and again wherever the year changes. */
const isYearNew = (step: JourneyLineStep, previousStep: JourneyLineStep | null) =>
  !previousStep || step.happenedAt.getFullYear() !== previousStep.happenedAt.getFullYear()
