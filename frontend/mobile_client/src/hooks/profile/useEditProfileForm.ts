import type { UserProfile } from '@base/shared-types'
import { useState } from 'react'
import {
  addInterest,
  EditProfileValues,
  hasProfileChanges,
  MAX_BIO_LENGTH,
  toEditProfileValues,
} from './editProfileValues'

/** What is typed in Edit Profile, and whether it can be saved. */
export const useEditProfileForm = (profile: UserProfile) => {
  const [values, setValues] = useState<EditProfileValues>(() => toEditProfileValues(profile))

  const isNameMissing = values.displayName.trim().length === 0
  const bioExcessLength = Math.max(0, values.bio.length - MAX_BIO_LENGTH)

  const changeValues = (changedValues: Partial<EditProfileValues>) =>
    setValues((previousValues) => ({ ...previousValues, ...changedValues }))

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
    hasUnsavedChanges: hasProfileChanges(profile, values),
    changeValues,
    addInterestDraft,
    removeInterest,
  }
}
