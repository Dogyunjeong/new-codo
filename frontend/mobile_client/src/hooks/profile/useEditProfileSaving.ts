import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'
import { EditProfileValues, toProfileUpdate } from './editProfileValues'
import { notifyProfileChanged } from './profileChanges'

export const useEditProfileSaving = () => {
  const { t } = useTranslation()
  const { updateUser } = useAuth()
  const { showToast } = useToast()
  const [isSaving, setIsSaving] = useState(false)

  /** `onSaved` runs while `isSaving` is still true, so the fields stay locked until the screen closes. */
  const saveProfile = async (values: EditProfileValues, onSaved: () => void) => {
    setIsSaving(true)

    try {
      const savedProfile = await ProfileService.getInstance().updateOwnProfile(
        toProfileUpdate(values)
      )

      updateUser({
        displayName: savedProfile.displayName,
        bio: savedProfile.bio,
        ...(savedProfile.avatarUrl && { photoURL: savedProfile.avatarUrl }),
      })
      notifyProfileChanged()
      onSaved()
    } catch {
      setIsSaving(false)
      showToast({ message: t('profile.edit.saveFailed'), variant: 'error' })
    }
  }

  return { isSaving, saveProfile }
}
