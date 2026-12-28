import { JourneyLineStep } from '@base/shared-types'
import { LinePosition } from '../../../line/linePositions'
import { LineEntrance, LineExit } from '../../../line/lineRowTypes'

/** The step of someone else that a step was inspired by, right above that step */
export interface InspiredByLineRow {
  kind: 'inspiredBy'
  key: string
  step: JourneyLineStep
  position: LinePosition
  isBeforeFirstStep: boolean
}

export interface StepLineRow {
  kind: 'step'
  key: string
  step: JourneyLineStep
  enters: LineEntrance
  leaves: LineExit
  /** Set when the time until the next step is written in this row */
  nextStepDate: Date | null
  isYearShown: boolean
  isLastStep: boolean
  isDrawnIn: boolean
  isDrawnToNext: boolean
}

/** The people whose steps were inspired by a step, right below that step */
export interface RelatedPeopleLineRow {
  kind: 'relatedPeople'
  key: string
  step: JourneyLineStep
  position: LinePosition
  leaves: LineExit
}

/** Only the time until the next step, where something else stands between the two */
export interface GapLineRow {
  kind: 'gap'
  key: string
  position: LinePosition
  leaves: LineExit
  earlierDate: Date
  laterDate: Date
  isDrawnToNext: boolean
}

/**
 * `fold` stands for the steps in the middle of a long journey and opens them.
 * `closeFold` stands above them once they are open.
 */
export interface FoldLineRow {
  kind: 'fold' | 'closeFold'
  key: string
  foldedSteps: JourneyLineStep[]
}

export type JourneyLineRow =
  | InspiredByLineRow
  | StepLineRow
  | RelatedPeopleLineRow
  | GapLineRow
  | FoldLineRow
