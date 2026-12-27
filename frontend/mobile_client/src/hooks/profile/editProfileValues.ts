import { JOURNEY_CATEGORIES, type UserProfile } from '@base/shared-types'

export const MAX_NAME_LENGTH = 50
export const MAX_BIO_LENGTH = 150
export const MAX_INTERESTS = 5
export const MAX_INTEREST_LENGTH = 30

export interface EditProfileValues {
  displayName: string
  bio: string
  interests: string[]
  /** Typed in the tag field, but not added yet */
  interestDraft: string
  /** A photo chosen on this phone; it uploads with Save. */
  localAvatarUri?: string
}

export const toEditProfileValues = (profile: UserProfile): EditProfileValues => ({
  displayName: profile.displayName,
  bio: profile.bio ?? '',
  interests: profile.interests,
  interestDraft: '',
})

const isSameInterest = (interest: string, otherInterest: string) =>
  interest.toLowerCase() === otherInterest.toLowerCase()

/** "Career" typed by hand becomes the key "career", which the For You feed knows. */
const toStoredInterest = (typedInterest: string): string => {
  const interest = typedInterest.trim().replace(/\s+/g, ' ')

  return JOURNEY_CATEGORIES.find((category) => isSameInterest(category, interest)) ?? interest
}

/** The interests with the typed one added, unless it is empty, already there or one too many. */
export const addInterest = (interests: string[], typedInterest: string): string[] => {
  const newInterest = toStoredInterest(typedInterest)
  const isAlreadyAdded = interests.some((interest) => isSameInterest(interest, newInterest))

  if (!newInterest || isAlreadyAdded || interests.length >= MAX_INTERESTS) {
    return interests
  }

  return [...interests, newInterest]
}

/** What Save stores. A tag that was typed but not added counts too, so it isn't lost. */
export const toProfileUpdate = (values: EditProfileValues) => ({
  displayName: values.displayName.trim(),
  bio: values.bio.trim(),
  interests: addInterest(values.interests, values.interestDraft),
  localAvatarUri: values.localAvatarUri,
})

export const hasProfileChanges = (profile: UserProfile, values: EditProfileValues): boolean => {
  const profileUpdate = toProfileUpdate(values)
  const isInterestChanged =
    profileUpdate.interests.length !== profile.interests.length ||
    profileUpdate.interests.some((interest, index) => interest !== profile.interests[index])

  return (
    isInterestChanged ||
    profileUpdate.localAvatarUri !== undefined ||
    profileUpdate.displayName !== profile.displayName.trim() ||
    profileUpdate.bio !== (profile.bio ?? '').trim()
  )
}
