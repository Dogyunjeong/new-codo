import type { TFunction } from 'i18next'
import { isSameCalendarDay, toCalendarDay } from './calendarDay'

interface NeighbourSteps {
  earlierStepDate?: Date
  laterStepDate?: Date
}

/** "June 1", with the year when it isn't this year. */
const formatStepDay = (date: Date, now: Date, language: string): string =>
  date.toLocaleDateString(language, {
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
    month: 'long',
    day: 'numeric',
  })

/** Says where on the journey the chosen date is, or null in a journey without other steps. */
export const getNeighbourStepsText = (
  { earlierStepDate, laterStepDate }: NeighbourSteps,
  now: Date,
  t: TFunction,
  language: string
): string | null => {
  const formatDay = (date: Date) => formatStepDay(date, now, language)

  if (earlierStepDate && laterStepDate) {
    const isOneDay = isSameCalendarDay(toCalendarDay(earlierStepDate), toCalendarDay(laterStepDate))

    return isOneDay
      ? t('stepDate.betweenStepsOfOneDay', { date: formatDay(earlierStepDate) })
      : t('stepDate.betweenSteps', {
          earlierDate: formatDay(earlierStepDate),
          laterDate: formatDay(laterStepDate),
        })
  }

  if (earlierStepDate) {
    return t('stepDate.afterStep', { earlierDate: formatDay(earlierStepDate) })
  }

  if (laterStepDate) {
    return t('stepDate.beforeStep', { laterDate: formatDay(laterStepDate) })
  }

  return null
}
