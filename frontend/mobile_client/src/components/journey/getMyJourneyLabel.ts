import type { OwnJourney } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'

/** Everything the top of the card shows about the journey, for a screen reader. */
export const getMyJourneyLabel = (
  journey: Pick<OwnJourney, 'title' | 'isPrivate' | 'activity' | 'stepsCount'>,
  lastStepCaption: string,
  t: TFunction,
): string =>
  [
    journey.title,
    journey.isPrivate && t('stepVisibility.onlyYouMarkLabel'),
    getJourneyActivityLabel(journey, t),
    lastStepCaption,
  ]
    .filter(Boolean)
    .join(', ')
