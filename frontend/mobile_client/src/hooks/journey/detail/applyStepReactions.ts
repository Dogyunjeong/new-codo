import type { StepDetails } from '@base/shared-types'
import { withLike } from '../../feed/stepValues'

/** The step as it shows once the viewer's own like and save are applied. */
export const applyStepReactions = (
  step: StepDetails,
  { isLikedByMe, isSavedByMe }: Pick<StepDetails, 'isLikedByMe' | 'isSavedByMe'>,
): StepDetails => {
  const likedStep = withLike(step, isLikedByMe)

  // `withLike` leaves the count of an unchanged like alone, also when the stored one is below zero.
  return { ...likedStep, likesCount: Math.max(0, likedStep.likesCount), isSavedByMe }
}
