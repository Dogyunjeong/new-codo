import type { JourneySummary } from '@base/shared-types'
import type { TFunction } from 'i18next'

/** Empty for a journey without steps, which is neither active nor ongoing yet. */
export const getJourneyActivityLabel = (journey: JourneySummary, t: TFunction): string => {
  if (journey.stepsCount === 0) {
    return ''
  }

  return t(`common.cards.journeyActivity.${journey.activity}`)
}
