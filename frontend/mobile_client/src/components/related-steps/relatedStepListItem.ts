/** A step that someone wrote after another one inspired it. */
export interface RelatedStepListItem {
  stepId: string
  personName: string
  avatarUrl?: string
  /** The day it happened */
  date: Date
  /** How the step starts. Empty when the step is photos only. */
  excerpt: string
}
