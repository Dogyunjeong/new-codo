import type { ProfileTabId } from '../../../hooks/profile/profileData'

/**
 * - `timeline`: a step of the person whose profile this is, named by what kind of step it is.
 * - `card`: a step of someone else, which has to say who wrote it.
 */
export type StepRowLayout = 'timeline' | 'card'

/** Only Saved can hold steps of other people. */
export const getStepRowLayout = (tabId: ProfileTabId, isOwnStep: boolean): StepRowLayout => {
  if (tabId === 'saved' && !isOwnStep) {
    return 'card'
  }

  return 'timeline'
}

/** Related is about which step inspired yours, so only there it is part of the step. */
export const isInspirationShownIn = (tabId: ProfileTabId): boolean => tabId === 'related'
