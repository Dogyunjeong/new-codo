import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { formatStepTime } from '../step-line/stepTimes'
import { formatRelativeTime } from './cardDates'

/** `shared` for a feed, which is sorted by it; `happened` for a step on its own or in its journey */
export type StepTimeShown = 'shared' | 'happened'

type StepTimes = Pick<StepDetails, 'createdAt' | 'happenedAt'>

const getStepTime = (
  { createdAt, happenedAt }: StepTimes,
  t: TFunction,
  language: string,
  timeShown: StepTimeShown,
): string => {
  if (timeShown === 'happened') {
    return formatStepTime({ date: happenedAt, sharedAt: createdAt }, t, language)
  }

  return formatRelativeTime(createdAt, t, language)
}

/** "Healing" and "4h ago"; a step outside a journey has no category. */
export const getCategoryAndTime = (
  step: StepTimes & Pick<StepDetails, 'journey'>,
  t: TFunction,
  language: string,
  timeShown: StepTimeShown = 'shared',
): string[] => {
  const { journey } = step
  const time = getStepTime(step, t, language, timeShown)

  if (!journey) {
    return [time]
  }

  return [t(`common.categories.${journey.category}`), time]
}
