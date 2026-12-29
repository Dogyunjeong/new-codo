import type { JourneyLineStep } from '@base/shared-types'
import type { StepChange } from '../../feed/stepChanges'
import type { JourneyDetail } from './loadJourneyDetail'

/**
 * Shows an "I'm With You" that was turned on or off here or on another screen. Takes only that
 * from the change: this page keeps its own record of saves and of who can see a step.
 */
export const applyLikeChange = (detail: JourneyDetail, change: StepChange): JourneyDetail => {
  if (change.type !== 'updated') {
    return detail
  }

  const showLike = (step: JourneyLineStep): JourneyLineStep => {
    if (step.id !== change.stepId) {
      return step
    }

    const { isLikedByMe, likesCount } = change.applyChange(step)

    return { ...step, isLikedByMe, likesCount }
  }

  return { ...detail, steps: detail.steps.map(showLike) }
}
