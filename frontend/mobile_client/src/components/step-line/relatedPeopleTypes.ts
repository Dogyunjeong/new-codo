import type { LineExit, LinePosition } from '../line'
import type { RelatedStep } from './relatedPeopleText'
import type { StepPerson } from './stepPerson'

export interface RelatedPeopleRowProps {
  /** Some of them are enough. The first two are named. */
  people: StepPerson[]
  /** Everyone who related to the step */
  totalCount?: number
  relatedStep?: RelatedStep
  /** The step that one person wrote after this one */
  quote?: string
  /** Leave it out where the row is not on the line, such as under a journey's short line. */
  position?: LinePosition
  leaves?: LineExit
  /** False below the Relate button, whose own curve already leads away */
  isBranchShown?: boolean
  /** Opens the step of one person, or the list of several */
  onPress?: () => void
  testID?: string
}

/** What both layouts show, once it is clear that there is something to say. */
export interface ShownRelatedPeople {
  people: StepPerson[]
  text: string
  /** Empty when there is none */
  quote: string
  /** One person's step opens at once, several people's in a list. */
  pressHint: string
  onPress?: () => void
  testID?: string
}
