import type { StepMoment } from '@base/shared-types'
import type { LineExit } from '../line'

/** What the reader can do with a step. A button only shows with its callback. */
export interface StepLineActionsProps {
  authorName: string
  moment: StepMoment
  /** Where the row below sits, or `open` when there is no next step yet. Straight on by default. */
  leaves?: LineExit
  isWithYou: boolean
  onWithYouPress?: () => void
  /** Everyone who is with the author. Only shown in one row: elsewhere `WithYouPeople` says it. */
  withYouCount?: number
  /** Only read aloud */
  commentsCount?: number
  onCommentPress?: () => void
  isSaved?: boolean
  onSavePress?: () => void
  onRelatePress?: () => void
  testIDs?: Partial<Record<'withYou' | 'comment' | 'save' | 'relate', string>>
}
