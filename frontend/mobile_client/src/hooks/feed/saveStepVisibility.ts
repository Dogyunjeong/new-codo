import type { StepDetails } from '@base/shared-types'
import { PostService } from '../../services/PostService'
import { publishStepChange } from './stepChanges'
import { withoutQuote, withPrivacy } from './stepValues'

/** When it can't be looked up, the quote stays until the screen loads again. */
const isQuoteGone = async (stepId: string): Promise<boolean> => {
  try {
    const savedStep = await PostService.getInstance().getStep(stepId)

    return savedStep !== null && !savedStep.inspiredBy
  } catch {
    return false
  }
}

/**
 * Saves who can see the step, and then shows it on every open screen. Not the other way around:
 * "Only you" must never be on screen while others can still read the step. Rejects when it isn't
 * saved.
 */
export const saveStepVisibility = async (step: StepDetails, isPrivate: boolean): Promise<void> => {
  await PostService.getInstance().setStepPrivate(step.id, isPrivate)
  publishStepChange({
    type: 'updated',
    stepId: step.id,
    applyChange: (shownStep) => withPrivacy(shownStep, isPrivate),
  })

  // Opening a step also removes its quote of a step that became private in the meantime.
  if (isPrivate || !step.inspiredBy) {
    return
  }

  if (await isQuoteGone(step.id)) {
    publishStepChange({ type: 'updated', stepId: step.id, applyChange: withoutQuote })
  }
}
