import type { StepInspiration, StepMoment } from '@base/shared-types'

export const STEP_CONTENT_MAX_LENGTH = 500
export const STEP_PHOTOS_MAX_COUNT = 4

/** What opens on top of the form to choose or type something */
export type NewStepPicker = 'journey' | 'link' | 'inspiration' | 'audience' | 'date'

export interface NewStepInspiration extends StepInspiration {
  /** Decides what the form asks. Left out when it is not known. */
  moment?: StepMoment
}

/** Everything the person has filled in */
export interface NewStepFormValues {
  journeyId: string | null
  content: string
  /** Photos as they are on the phone, or data addresses in a browser */
  photoUris: string[]
  linkUrl: string | null
  moment: StepMoment
  isMilestone: boolean
  inspiration: NewStepInspiration | null
  /** Only the author sees the step, also in a public journey */
  isPrivate: boolean
  /** Null for today: the moment the step is shared, also when that is days after the draft was kept */
  happenedAt: Date | null
}

/** The form as it is kept on the phone */
export interface NewStepDraft extends NewStepFormValues {
  /**
   * The id the step is saved under. Sharing may have saved it although it seemed to
   * fail, so the draft keeps the id. Null in drafts from before it was kept.
   */
  stepId: string | null
}

export const EMPTY_NEW_STEP_FORM_VALUES: NewStepFormValues = {
  journeyId: null,
  content: '',
  photoUris: [],
  linkUrl: null,
  moment: null,
  isMilestone: false,
  inspiration: null,
  isPrivate: false,
  happenedAt: null,
}
