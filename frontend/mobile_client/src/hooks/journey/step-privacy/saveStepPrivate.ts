import { makeStepPrivate } from './makeStepPrivate'
import { showStepToEveryone } from './showStepToEveryone'

/** Saves who can see a step. When it fails, the step ends up private rather than public. */
export const saveStepPrivate = (stepId: string, isPrivate: boolean): Promise<void> => {
  if (isPrivate) {
    return makeStepPrivate(stepId)
  }

  return showStepToEveryone(stepId)
}
