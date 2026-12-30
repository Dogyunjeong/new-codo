import type { StepWithOutcome } from '@base/shared-types'

export interface StepRow {
  kind: 'step'
  key: string
  step: StepWithOutcome
}

/** Stands where the steps in the middle of a long journey are, or were before they were opened. */
export interface FoldRow {
  kind: 'fold'
  key: string
  foldedStepsCount: number
  isUnfolded: boolean
}

export type JourneyStepRow = StepRow | FoldRow
