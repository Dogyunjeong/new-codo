import type { StepDetails } from '@base/shared-types'
import type { TFunction } from 'i18next'
import { formatRelativeTime } from './cardDates'

/** "Healing" and "4h ago"; a step outside a journey has no category. */
export const getCategoryAndTime = (
  { journey, createdAt }: Pick<StepDetails, 'journey' | 'createdAt'>,
  t: TFunction,
  language: string
): string[] => {
  const sharedAt = formatRelativeTime(createdAt, t, language)

  if (!journey) {
    return [sharedAt]
  }

  return [t(`common.categories.${journey.category}`), sharedAt]
}
