import type { JourneyLineStep, OwnJourney } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { formatLongDate } from '../cards/cardDates'
import { getStepAnswersText } from '../step-line/getStepAnswersText'
import { getStepShortText } from '../step-line/getStepShortText'
import { getCalendarDaysBetween } from '../step-line/stepGap'
import { getStepPerson } from './getStepPerson'

export interface MyJourneyTexts {
  lastStepCaption: string
  words: string
  /** Who is with the user on the last step, and its comments */
  news: string | null
}

const MAX_DAYS_TOLD_AS_AGO = 13

const getLastStepCaption = (happenedAt: Date, t: TFunction, language: string) => {
  const daysAgo = getCalendarDaysBetween(happenedAt, new Date())

  if (daysAgo <= 0) {
    return t('journey.myJourneys.lastStep.today')
  }

  if (daysAgo === 1) {
    return t('journey.myJourneys.lastStep.yesterday')
  }

  if (daysAgo <= MAX_DAYS_TOLD_AS_AGO) {
    return t('journey.myJourneys.lastStep.daysAgo', { count: daysAgo })
  }

  return t('journey.myJourneys.lastStep.onDate', { date: formatLongDate(happenedAt, language) })
}

const getLastStepTexts = (
  lastStep: JourneyLineStep,
  t: TFunction,
  language: string,
): MyJourneyTexts => ({
  lastStepCaption: getLastStepCaption(lastStep.happenedAt, t, language),
  words: getStepShortText({ text: lastStep.content, hasPhotos: lastStep.photoUrls.length > 0 }, t),
  news: getStepAnswersText(
    {
      people: lastStep.likedBy.map(getStepPerson),
      totalCount: lastStep.likesCount,
      commentsCount: lastStep.commentsCount,
    },
    t,
  ),
})

const getTextsWithoutSteps = (t: TFunction): MyJourneyTexts => ({
  lastStepCaption: t('journey.myJourneys.noSteps'),
  words: t('journey.myJourneys.startingPoint'),
  news: null,
})

export const getMyJourneyTexts = (
  { lastStep }: Pick<OwnJourney, 'lastStep'>,
  t: TFunction,
  language: string,
): MyJourneyTexts => {
  if (!lastStep) {
    return getTextsWithoutSteps(t)
  }

  return getLastStepTexts(lastStep, t, language)
}
