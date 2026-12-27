import type { UserProfile } from '@base/shared-types'
import { useState } from 'react'
import {
  addInterest,
  EditProfileValues,
  findEditProfileChanges,
  MAX_BIO_LENGTH,
  toEditProfileValues,
} from './editProfileValues'

/** What is typed in Edit Profile, and whether it can be saved. */
export const useEditProfileForm = (profile: UserProfile) => {
  const [storedProfile, setStoredProfile] = useState(profile)
  const [values, setValues] = useState<EditProfileValues>(() => toEditProfileValues(profile))

  const isNameMissing = values.displayName.trim().length === 0
  const changes = findEditProfileChanges(storedProfile, values)
  const bioExcessLength = Math.max(0, values.bio.length - MAX_BIO_LENGTH)

  const changeValues = (changedValues: Partial<EditProfileValues>) =>
    setValues((previousValues) => ({ ...previousValues, ...changedValues }))

  /** The username can be stored while the rest fails; the next Save then leaves it out. */
  const acceptStoredUsername = (username: string) => {
    setStoredProfile((previousProfile) => ({ ...previousProfile, username }))
    changeValues({ username })
  }

  const addInterestDraft = () =>
    setValues((previousValues) => ({
      ...previousValues,
      interests: addInterest(previousValues.interests, previousValues.interestDraft),
      interestDraft: '',
    }))

  const removeInterest = (removedInterest: string) =>
    setValues((previousValues) => ({
      ...previousValues,
      interests: previousValues.interests.filter((interest) => interest !== removedInterest),
    }))

  return {
    values,
    isNameMissing,
    bioExcessLength,
    isValid: !isNameMissing && bioExcessLength === 0,
    changes,
    hasUnsavedChanges: changes.username !== undefined || changes.profile !== undefined,
    changeValues,
    acceptStoredUsername,
    addInterestDraft,
    removeInterest,
  }
}
