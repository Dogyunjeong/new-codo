import { ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { getCalendarDaysBetween } from './stepGap'

/** "What happened next?", or "What happened since?" once the journey is no longer Active. */
export const getNextStepQuestion = (
  lastStepDate: Date | null | undefined,
  t: TFunction,
): string => {
  if (!lastStepDate) {
    return t('common.stepLine.nextStepPrompt.next')
  }

  const daysSinceLastStep = getCalendarDaysBetween(lastStepDate, new Date())

  if (daysSinceLastStep >= ACTIVE_JOURNEY_MAX_DAYS_SINCE_LAST_STEP) {
    return t('common.stepLine.nextStepPrompt.since')
  }

  return t('common.stepLine.nextStepPrompt.next')
}
