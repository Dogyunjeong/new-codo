import type { StepDetails } from '@base/shared-types'

/** Returns the same step when it already is that way, because a change can arrive twice. */
export const withLike = <Step extends StepDetails>(step: Step, isLikedByMe: boolean): Step => {
  if (step.isLikedByMe === isLikedByMe) {
    return step
  }

  const likesCountChange = isLikedByMe ? 1 : -1

  return { ...step, isLikedByMe, likesCount: Math.max(0, step.likesCount + likesCountChange) }
}

/** The author's choice for this one step. The journey's own choice stays in `journey.isPrivate`. */
export const withPrivacy = <Step extends StepDetails>(step: Step, isPrivate: boolean): Step => {
  if (step.isPrivate === isPrivate) {
    return step
  }

  return { ...step, isPrivate }
}

/** Takes away the words that the step quotes. */
export const withoutQuote = <Step extends StepDetails>(step: Step): Step => {
  if (!step.inspiredBy) {
    return step
  }

  return { ...step, inspiredBy: null }
}

/** The same, but only when the words are this person's. */
export const withoutQuoteOf = <Step extends StepDetails>(step: Step, username: string): Step => {
  if (step.inspiredBy?.authorUsername !== username) {
    return step
  }

  return withoutQuote(step)
}
