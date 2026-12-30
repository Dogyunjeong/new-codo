import type { StepDetails } from '@base/shared-types'
import { PostService } from '../../services/PostService'
import { saveStepPrivate } from '../journey/step-privacy/saveStepPrivate'
import { waitUntilStepPrivacySettles } from '../journey/step-privacy/stepPrivacyQueue'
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

const showStepPrivacy = (stepId: string, isPrivate: boolean): void => {
  publishStepChange({
    type: 'updated',
    stepId,
    applyChange: (shownStep) => withPrivacy(shownStep, isPrivate),
  })
}

/**
 * A failed save can still have arrived, and sharing that failed is made private again. So only once
 * nothing is being saved anymore do the open screens get what the server really has.
 */
const showSettledStepPrivacy = async (stepId: string): Promise<void> => {
  try {
    await waitUntilStepPrivacySettles(stepId)
    const savedStep = await PostService.getInstance().getStep(stepId)

    if (savedStep) {
      showStepPrivacy(stepId, savedStep.isPrivate)
    }
  } catch {
    // The screens keep what they show until they load again.
  }
}

/**
 * Saves who can see the step, and then shows it on every open screen. Not the other way around:
 * "Only you" must never be on screen while others can still read the step. Rejects when it isn't
 * saved.
 */
export const saveStepVisibility = async (step: StepDetails, isPrivate: boolean): Promise<void> => {
  try {
    await saveStepPrivate(step.id, isPrivate)
  } catch (error) {
    void showSettledStepPrivacy(step.id)

    throw error
  }

  showStepPrivacy(step.id, isPrivate)

  // Opening a step also removes its quote of a step that became private in the meantime.
  if (isPrivate || !step.inspiredBy) {
    return
  }

  if (await isQuoteGone(step.id)) {
    publishStepChange({ type: 'updated', stepId: step.id, applyChange: withoutQuote })
  }
}
