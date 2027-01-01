import { JOURNEY_CATEGORIES, type UserProfile } from '@base/shared-types'
import type { UpdateOwnProfileInput } from '../../services/ProfileService'

export const MAX_NAME_LENGTH = 50
export const MAX_BIO_LENGTH = 150
export const MAX_INTERESTS = 5
export const MAX_INTEREST_LENGTH = 30

export interface EditProfileValues {
  displayName: string
  username: string
  bio: string
  interests: string[]
  /** Typed in the tag field, but not added yet */
  interestDraft: string
  /** A photo chosen on this phone; it uploads with Save. */
  localAvatarUri?: string
}

/** What Save has to store. The username is stored on its own, because it can be refused. */
export interface EditProfileChanges {
  username?: string
  profile?: UpdateOwnProfileInput
}

export const toEditProfileValues = (profile: UserProfile): EditProfileValues => ({
  displayName: profile.displayName,
  username: profile.username,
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

/** The name field shows the username of someone without a name, which is no name to store. */
const findNameChange = (
  profile: UserProfile,
  values: EditProfileValues
): Pick<UpdateOwnProfileInput, 'displayName'> => {
  const displayName = values.displayName.trim()

  return displayName === profile.displayName.trim() ? {} : { displayName }
}

/** A tag that was typed but not added counts too, so it isn't lost. */
const toProfileUpdate = (
  profile: UserProfile,
  values: EditProfileValues
): UpdateOwnProfileInput => ({
  ...findNameChange(profile, values),
  bio: values.bio.trim(),
  interests: addInterest(values.interests, values.interestDraft),
  localAvatarUri: values.localAvatarUri,
})

const findProfileChange = (
  profile: UserProfile,
  values: EditProfileValues
): UpdateOwnProfileInput | undefined => {
  const profileUpdate = toProfileUpdate(profile, values)
  const isInterestChanged =
    profileUpdate.interests.length !== profile.interests.length ||
    profileUpdate.interests.some((interest, index) => interest !== profile.interests[index])
  const isProfileChanged =
    isInterestChanged ||
    profileUpdate.localAvatarUri !== undefined ||
    profileUpdate.displayName !== undefined ||
    profileUpdate.bio !== (profile.bio ?? '').trim()

  return isProfileChanged ? profileUpdate : undefined
}

/** The form in which the data layer stores a username: ' @Brave_Comet' becomes 'brave_comet'. */
const toStoredUsername = (typedUsername: string): string =>
  typedUsername.trim().replace(/^@/, '').toLowerCase()

/** The person's own name in other upper or lower case is no change. */
const findUsernameChange = (
  profile: UserProfile,
  values: EditProfileValues
): string | undefined => {
  const username = toStoredUsername(values.username)

  return username === toStoredUsername(profile.username) ? undefined : username
}

export const findEditProfileChanges = (
  profile: UserProfile,
  values: EditProfileValues
): EditProfileChanges => ({
  username: findUsernameChange(profile, values),
  profile: findProfileChange(profile, values),
})
