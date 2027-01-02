import {
  COMMUNITY_IDS,
  type CommunityId,
  type JourneyCategory,
  type JourneySummary,
  type UpdateJourneyRequest,
} from '@base/shared-types'

export interface JourneyFormValues {
  title: string
  description: string
  /** Missing until the person picks one */
  category?: JourneyCategory
  /** Null or missing for no community */
  community?: CommunityId | null
  isPrivate: boolean
}

export const EMPTY_JOURNEY_FORM_VALUES: JourneyFormValues = {
  title: '',
  description: '',
  category: undefined,
  community: null,
  isPrivate: false,
}

/** Null also for a community that this version of the app doesn't know. */
const toKnownCommunity = (community: JourneySummary['community']): CommunityId | null =>
  COMMUNITY_IDS.find((communityId) => communityId === community) ?? null

export const toJourneyFormValues = (journey: JourneySummary): JourneyFormValues => ({
  title: journey.title,
  description: journey.description,
  category: journey.category,
  community: toKnownCommunity(journey.community),
  // Journeys from before this field existed count as private, as in firestore.rules.
  isPrivate: journey.isPrivate !== false,
})

/** The values as they are stored: without spaces around the texts, and null for no community. */
export const toStoredJourneyValues = (values: JourneyFormValues): JourneyFormValues => ({
  ...values,
  title: values.title.trim(),
  description: values.description.trim(),
  community: values.community ?? null,
})

/** What was emptied is a change too: a description comes back as '', a community as null. */
export const getChangedJourneyFields = (
  savedValues: JourneyFormValues,
  currentValues: JourneyFormValues
): UpdateJourneyRequest => {
  const storedValues = toStoredJourneyValues(savedValues)
  const changedEntries = Object.entries(toStoredJourneyValues(currentValues)).filter(
    ([field, value]) => value !== storedValues[field as keyof JourneyFormValues]
  )

  return Object.fromEntries(changedEntries) as UpdateJourneyRequest
}

export const hasChangedJourneyFields = (
  savedValues: JourneyFormValues,
  currentValues: JourneyFormValues
): boolean => Object.keys(getChangedJourneyFields(savedValues, currentValues)).length > 0
