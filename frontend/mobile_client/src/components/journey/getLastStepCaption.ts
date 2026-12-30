import type { OwnJourney } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { formatStepTime } from '../step-line/stepTimes'

/** "Last step: 2d ago", under the name of a journey. The time reads as on the step itself. */
export const getLastStepCaption = (
  { lastStep }: Pick<OwnJourney, 'lastStep'>,
  t: TFunction,
  language: string,
): string => {
  if (!lastStep) {
    return t('journey.myJourneys.noSteps')
  }

  const { happenedAt, createdAt } = lastStep

  return t('journey.myJourneys.lastStep', {
    time: formatStepTime({ date: happenedAt, sharedAt: createdAt }, t, language),
  })
}
