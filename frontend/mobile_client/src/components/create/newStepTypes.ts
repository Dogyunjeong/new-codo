import type { StepInspiration, StepMoment } from '@base/shared-types'

export const STEP_CONTENT_MAX_LENGTH = 500
export const STEP_PHOTOS_MAX_COUNT = 4

/** Everything the person has filled in. A kept draft is stored in the same shape. */
export interface NewStepFormValues {
  journeyId: string | null
  content: string
  /** Photos as they are on the phone, or data addresses in a browser */
  photoUris: string[]
  linkUrl: string | null
  moment: StepMoment
  isMilestone: boolean
  inspiration: StepInspiration | null
}

export const EMPTY_NEW_STEP_FORM_VALUES: NewStepFormValues = {
  journeyId: null,
  content: '',
  photoUris: [],
  linkUrl: null,
  moment: null,
  isMilestone: false,
  inspiration: null,
}
