const FIRST_STEPS_COUNT = 1
const LAST_STEPS_COUNT = 4
/** The fold's own row takes the place of one step, so hiding a single one gains nothing. */
const MIN_HIDDEN_STEPS_COUNT = 2

interface FoldOptions {
  isUnfolded: boolean
  /** Steps that are never hidden, such as one that was just added with an old date. */
  mustShowStepIds: string[]
}

export interface FoldedJourneySteps<Step> {
  /** Stays true while unfolded, so the steps can be folded again. */
  canFold: boolean
  firstSteps: Step[]
  /** Empty while unfolded: the steps are then at the start of `lastSteps`. */
  hiddenSteps: Step[]
  lastSteps: Step[]
}

/** Where the hidden steps start and end; `end` is the first one shown again. */
interface HiddenRange {
  start: number
  end: number
}

const getLength = ({ start, end }: HiddenRange) => end - start

/** The longest run of steps between those that must be shown. */
const findHiddenRange = (stepIds: string[], mustShowStepIds: string[]): HiddenRange => {
  const middleEnd = stepIds.length - LAST_STEPS_COUNT
  const shownIndexes = stepIds
    .map((_, index) => index)
    .filter(
      (index) =>
        index >= FIRST_STEPS_COUNT &&
        index < middleEnd &&
        mustShowStepIds.includes(stepIds[index]),
    )
  const starts = [FIRST_STEPS_COUNT, ...shownIndexes.map((index) => index + 1)]
  const ends = [...shownIndexes, middleEnd]

  return starts
    .map((start, index) => ({ start, end: ends[index] }))
    .reduce((longest, range) => (getLength(range) > getLength(longest) ? range : longest))
}

/** Splits a journey's steps, oldest first, into the shown ends and the hidden middle. */
export const foldJourneySteps = <Step extends { id: string }>(
  steps: Step[],
  { isUnfolded, mustShowStepIds }: FoldOptions,
): FoldedJourneySteps<Step> => {
  const hiddenRange = findHiddenRange(
    steps.map(({ id }) => id),
    mustShowStepIds,
  )

  if (getLength(hiddenRange) < MIN_HIDDEN_STEPS_COUNT) {
    return { canFold: false, firstSteps: steps, hiddenSteps: [], lastSteps: [] }
  }

  const { start, end } = hiddenRange
  const firstSteps = steps.slice(0, start)

  if (isUnfolded) {
    return { canFold: true, firstSteps, hiddenSteps: [], lastSteps: steps.slice(start) }
  }

  return {
    canFold: true,
    firstSteps,
    hiddenSteps: steps.slice(start, end),
    lastSteps: steps.slice(end),
  }
}
