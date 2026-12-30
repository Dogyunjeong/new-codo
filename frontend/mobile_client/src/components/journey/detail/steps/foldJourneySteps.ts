const FIRST_STEPS_COUNT = 1
const LAST_STEPS_COUNT = 4
/** The fold's own row takes the place of one step, so folding a single one gains nothing. */
const MIN_FOLDED_STEPS_COUNT = 2

interface FoldedJourneySteps<Step> {
  firstSteps: Step[]
  /** The middle of the journey, which the fold hides and shows */
  foldedSteps: Step[]
  lastSteps: Step[]
}

/** Where the folded steps start and end; `end` is the first one after them. */
interface FoldedRange {
  start: number
  end: number
}

const getLength = ({ start, end }: FoldedRange) => end - start

/** The middle of the journey, or its longer part beside a step in it that must be shown. */
const findFoldedRange = (stepsCount: number, mustShowIndex: number): FoldedRange => {
  const middle = { start: FIRST_STEPS_COUNT, end: stepsCount - LAST_STEPS_COUNT }

  if (mustShowIndex < middle.start || mustShowIndex >= middle.end) {
    return middle
  }

  const beforeShownStep = { start: middle.start, end: mustShowIndex }
  const afterShownStep = { start: mustShowIndex + 1, end: middle.end }

  return getLength(afterShownStep) > getLength(beforeShownStep) ? afterShownStep : beforeShownStep
}

/** Splits a journey's steps, oldest first. Null when there are too few steps to fold. */
export const foldJourneySteps = <Step extends { id: string }>(
  steps: Step[],
  /** Never folded, such as a step that was just added with an old date */
  mustShowStepId: string | null,
): FoldedJourneySteps<Step> | null => {
  const mustShowIndex = steps.findIndex(({ id }) => id === mustShowStepId)
  const foldedRange = findFoldedRange(steps.length, mustShowIndex)

  if (getLength(foldedRange) < MIN_FOLDED_STEPS_COUNT) {
    return null
  }

  const { start, end } = foldedRange

  return {
    firstSteps: steps.slice(0, start),
    foldedSteps: steps.slice(start, end),
    lastSteps: steps.slice(end),
  }
}
