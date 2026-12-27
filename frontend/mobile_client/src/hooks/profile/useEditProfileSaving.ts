import { UsernameError, type UsernameErrorCode } from '@base/shared-api-controllers/firestore'
import type { UserProfile } from '@base/shared-types'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'
import { EditProfileChanges } from './editProfileValues'
import { notifyProfileChanged } from './profileChanges'
import { getSignedInUserId } from './signedInUserId'

interface SaveHandlers {
  /** Also runs when the rest of the profile fails after it */
  onUsernameStored: (username: string) => void
  onUsernameRefused: (username: string, problem: UsernameErrorCode) => void
  /** Runs while `isSaving` is still true, so the fields stay locked until the screen closes. */
  onSaved: () => void
}

/** Without a name, `displayName` is the username, which must not become the user's name. */
const toProfileOfUser = (
  { displayName, bio, avatarUrl }: UserProfile,
  isNameChanged: boolean
) => ({
  ...(isNameChanged && { displayName }),
  bio,
  ...(avatarUrl && { photoURL: avatarUrl }),
})

export const useEditProfileSaving = () => {
  const { t } = useTranslation()
  const { updateUser } = useAuth()
  const { showToast } = useToast()
  const [isSaving, setIsSaving] = useState(false)

  /**
   * The username goes first: only it can be refused, and then nothing is changed.
   * When the profile fails after it, the next Save has only the profile left.
   */
  const saveChanges = async (
    changes: EditProfileChanges,
    { onUsernameStored, onUsernameRefused, onSaved }: SaveHandlers
  ) => {
    const profileService = ProfileService.getInstance()
    const savingUserId = getSignedInUserId()
    const isAccountSwitched = () => getSignedInUserId() !== savingUserId
    const isNameChanged = changes.profile?.displayName !== undefined
    let storedUsername: string | undefined

    // Once per Save, so the open profiles reload only once.
    const publishStoredChanges = (storedProfile?: UserProfile) => {
      updateUser({
        ...(storedUsername && { username: storedUsername }),
        ...(storedProfile && toProfileOfUser(storedProfile, isNameChanged)),
      })
      notifyProfileChanged()
    }

    setIsSaving(true)

    try {
      if (changes.username !== undefined) {
        storedUsername = await profileService.chooseUsername(changes.username)
      }

      // The rest must not end up in the account that is signed in now.
      if (isAccountSwitched()) {
        return
      }

      const storedProfile =
        changes.profile && (await profileService.updateOwnProfile(changes.profile))

      if (isAccountSwitched()) {
        return
      }

      publishStoredChanges(storedProfile)
      onSaved()
    } catch (error) {
      if (isAccountSwitched()) {
        return
      }

      setIsSaving(false)

      if (error instanceof UsernameError && changes.username !== undefined) {
        onUsernameRefused(changes.username, error.code)
        return
      }

      if (storedUsername) {
        onUsernameStored(storedUsername)
        publishStoredChanges()
      }

      showToast({ message: t('profile.edit.saveFailed'), variant: 'error' })
    }
  }

  return { isSaving, saveChanges }
}
