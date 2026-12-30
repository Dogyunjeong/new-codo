import { JOURNEY_CATEGORIES, type JourneyCategory } from '@base/shared-types'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

const isJourneyCategory = (interest: string): interest is JourneyCategory =>
  JOURNEY_CATEGORIES.some((category) => category === interest)

/**
 * An interest is a journey category key such as "career", or any words a person
 * typed. Keys are stored as they are, because the For You feed compares them
 * with the category of a step; on screen they read like the category's name.
 */
export const useInterestLabel = () => {
  const { t } = useTranslation()

  return useCallback(
    (interest: string): string => {
      if (!isJourneyCategory(interest)) {
        return interest
      }

      return t(`common.categories.${interest}`)
    },
    [t]
  )
}
