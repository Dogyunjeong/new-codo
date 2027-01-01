import type { JourneySummary } from '@base/shared-types'
import type { NewStepFormValues } from '../../components/create/newStepTypes'

type JourneyPrivacy = Pick<JourneySummary, 'isPrivate'>

/** A step is private by its own choice, or because its whole journey is. */
export const isStepSavedPrivately = (
  isStepPrivate: boolean,
  journey: JourneyPrivacy | null
): boolean => isStepPrivate || (journey?.isPrivate ?? false)

/**
 * What was written for a private journey stays "Only you" when it moves to another one, until
 * the person opens it up themselves.
 */
export const getJourneyChange = (
  journeyId: string,
  leftJourney: JourneyPrivacy | null,
  hasContent: boolean
): Partial<NewStepFormValues> => {
  if (hasContent && leftJourney?.isPrivate) {
    return { journeyId, isPrivate: true }
  }

  return { journeyId }
}
