import { isStepSeenOnlyByAuthor, type StepPrivacy } from './isStepSeenOnlyByAuthor'

/** Nobody else can open a private step, or one in a private journey. */
export const isStepShareable = (step: StepPrivacy): boolean => !isStepSeenOnlyByAuthor(step)
