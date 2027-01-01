import type { JourneyCategory, JourneySummary, UpdateJourneyRequest } from '@base/shared-types'

export interface JourneyFormValues {
  title: string
  description: string
  /** Missing until the person picks one */
  category?: JourneyCategory
  isPrivate: boolean
}

export const EMPTY_JOURNEY_FORM_VALUES: JourneyFormValues = {
  title: '',
  description: '',
  category: undefined,
  isPrivate: false,
}

export const toJourneyFormValues = (journey: JourneySummary): JourneyFormValues => ({
  title: journey.title,
  description: journey.description,
  category: journey.category,
  // Journeys from before this field existed count as private, as in firestore.rules.
  isPrivate: journey.isPrivate !== false,
})

/** The values as they are stored: without spaces around the texts. */
export const trimJourneyTexts = (values: JourneyFormValues): JourneyFormValues => ({
  ...values,
  title: values.title.trim(),
  description: values.description.trim(),
})

/** An emptied description is a change too: it comes back as an empty text. */
export const getChangedJourneyFields = (
  savedValues: JourneyFormValues,
  currentValues: JourneyFormValues
): UpdateJourneyRequest => {
  const trimmedSavedValues = trimJourneyTexts(savedValues)
  const changedEntries = Object.entries(trimJourneyTexts(currentValues)).filter(
    ([field, value]) => value !== trimmedSavedValues[field as keyof JourneyFormValues]
  )

  return Object.fromEntries(changedEntries) as UpdateJourneyRequest
}

export const hasChangedJourneyFields = (
  savedValues: JourneyFormValues,
  currentValues: JourneyFormValues
): boolean => Object.keys(getChangedJourneyFields(savedValues, currentValues)).length > 0
