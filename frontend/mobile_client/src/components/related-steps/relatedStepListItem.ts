import type { StepDetails } from '@base/shared-types'

/** A step that someone wrote after another one inspired it. */
export interface RelatedStepListItem {
  stepId: string
  personName: string
  avatarUrl?: string
  /** The day it happened */
  date: Date
  source: StepDetails['source']
  /** How the step starts. Empty when the step is photos only. */
  excerpt: string
}
