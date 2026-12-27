import type { StepDetails } from '@base/shared-types'

/** Returns the same step when it already is that way, because a change can arrive twice. */
export const withLike = (step: StepDetails, isLikedByMe: boolean): StepDetails => {
  if (step.isLikedByMe === isLikedByMe) {
    return step
  }

  const likesCountChange = isLikedByMe ? 1 : -1

  return { ...step, isLikedByMe, likesCount: Math.max(0, step.likesCount + likesCountChange) }
}

/** Takes away the person's words that the step quotes. */
export const withoutQuoteOf = (step: StepDetails, username: string): StepDetails => {
  if (step.inspiredBy?.authorUsername !== username) {
    return step
  }

  return { ...step, inspiredBy: null }
}
