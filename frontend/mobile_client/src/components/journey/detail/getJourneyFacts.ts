import {
  DEFAULT_JOURNEY_CATEGORY,
  type JourneySummary,
  type StepDetails,
} from '@base/shared-types'
import type { TFunction } from 'i18next'
import { getJourneySince } from '../../../hooks/journey/detail/getJourneySince'
import { formatLongDate } from '../../cards/cardDates'
import { isSameCalendarDay, toCalendarDay } from '../../step-date/calendarDay'

interface JourneyFactsOptions {
  journey: Pick<JourneySummary, 'category' | 'createdAt'>
  /** The steps the reader received. Counting anything else could tell a visitor about hidden ones. */
  steps: Pick<StepDetails, 'happenedAt'>[]
  now: Date
  language: string
  t: TFunction
}

/** "Career • 12 steps since May 12, 2025" */
export const getJourneyFacts = ({
  journey,
  steps,
  now,
  language,
  t,
}: JourneyFactsOptions): string => {
  if (steps.length === 0) {
    return t('journey.detail.noSteps.title')
  }

  const category = t(`common.categories.${journey.category}`)
  const since = getJourneySince(journey, steps)

  if (!isSameCalendarDay(toCalendarDay(since), toCalendarDay(now))) {
    const stepsSince = t('journey.detail.stepsSince', {
      count: steps.length,
      date: formatLongDate(since, language),
    })
    return [category, stepsSince].join(' • ')
  }

  const beganToday = t('journey.detail.beganToday')

  // On its first day the journey may still be asking for a category below.
  if (journey.category === DEFAULT_JOURNEY_CATEGORY) {
    return beganToday
  }

  return [category, beganToday].join(' • ')
}
