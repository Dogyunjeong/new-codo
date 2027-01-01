import type { JourneySummary } from '@base/shared-types'
import type { TFunction } from 'i18next'

/** Undefined for a journey without steps, which is neither active nor ongoing yet. */
export const getJourneyActivityLabel = (
  { activity, stepsCount }: Pick<JourneySummary, 'activity' | 'stepsCount'>,
  t: TFunction
): string | undefined => {
  if (stepsCount === 0) {
    return undefined
  }

  return t(`common.cards.journeyActivity.${activity}`)
}
