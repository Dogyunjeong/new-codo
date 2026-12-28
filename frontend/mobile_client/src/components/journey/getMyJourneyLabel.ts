import type { OwnJourney } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { getJourneyActivityLabel } from './getJourneyActivityLabel'
import type { MyJourneyTexts } from './getMyJourneyTexts'

/** Everything a section shows about the journey, for a screen reader. */
export const getMyJourneyLabel = (
  journey: Pick<OwnJourney, 'title' | 'isPrivate' | 'activity' | 'stepsCount' | 'lastStep'>,
  { lastStepCaption, words, news }: MyJourneyTexts,
  t: TFunction,
) => {
  const onlyYouLabel = t('stepVisibility.onlyYouMarkLabel')

  return [
    journey.title,
    journey.isPrivate && onlyYouLabel,
    getJourneyActivityLabel(journey, t),
    lastStepCaption,
    journey.lastStep?.isPrivate && onlyYouLabel,
    words,
    news,
  ]
    .filter(Boolean)
    .join(', ')
}
