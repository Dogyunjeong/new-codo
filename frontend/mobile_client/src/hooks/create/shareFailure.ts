import {
  StepInspirationError,
  type StepInspirationErrorCode,
} from '@base/shared-api-controllers/firestore'

/** What was sent when sharing failed */
interface SharedChoices {
  journeyId: string
  inspirationStepId: string | undefined
}

export type ShareFailureReason = 'other' | StepInspirationErrorCode

export interface ShareFailure extends SharedChoices {
  reason: ShareFailureReason
}

const getShareFailureReason = (error: unknown): ShareFailureReason => {
  if (error instanceof StepInspirationError) {
    return error.code
  }

  return 'other'
}

export const toShareFailure = (error: unknown, choices: SharedChoices): ShareFailure => ({
  ...choices,
  reason: getShareFailureReason(error),
})

/** A failure over the inspiration is solved once the choice behind it has changed. */
export const isShareFailureSolved = (
  failure: ShareFailure,
  journeyId: string | null,
  inspirationStepId: string | undefined
): boolean => {
  if (failure.reason === 'other') {
    return false
  }

  if (failure.inspirationStepId !== inspirationStepId) {
    return true
  }

  return failure.reason === 'private' && failure.journeyId !== journeyId
}
