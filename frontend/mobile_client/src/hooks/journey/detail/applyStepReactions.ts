import type { StepDetails } from '@base/shared-types'
import { withLike } from '../../feed/stepValues'

/** The step as it shows once the viewer's own like and save are applied. */
export const applyStepReactions = <Step extends StepDetails>(
  step: Step,
  { isLikedByMe, isSavedByMe }: Pick<StepDetails, 'isLikedByMe' | 'isSavedByMe'>,
): Step => {
  const { likesCount } = withLike(step, isLikedByMe)

  // `withLike` leaves the count of an unchanged like alone, also when the stored one is below zero.
  return { ...step, isLikedByMe, likesCount: Math.max(0, likesCount), isSavedByMe }
}
