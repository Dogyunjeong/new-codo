import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import type { FieldErrorKey } from './authFieldChecks'
import { getSignInErrorCode } from './useAuthRequest'

type FailedSaveResult =
  | { status: 'refused'; usernameErrorKey: FieldErrorKey }
  | { status: 'failed' }

export type SaveUsernameResult = { status: 'saved' } | FailedSaveResult

/** What to show for a username that could not be saved. */
export const getFailedSaveResult = (errorCode: SignInErrorCode): FailedSaveResult => {
  switch (errorCode) {
    case 'usernameTaken':
      return { status: 'refused', usernameErrorKey: 'auth.fieldErrors.usernameTaken' }
    case 'usernameNotAllowed':
      return { status: 'refused', usernameErrorKey: 'auth.fieldErrors.usernameNotAllowed' }
    default:
      return { status: 'failed' }
  }
}

export const useSaveUsername = () => {
  const { chooseUsername } = useAuth()
  const [isSaving, setIsSaving] = useState(false)

  /**
   * `isSaving` stays true afterwards. After a success the app replaces the
   * screen; after anything else the caller shows the problem and calls `finishSaving`.
   */
  const saveUsername = async (username: string): Promise<SaveUsernameResult> => {
    setIsSaving(true)

    try {
      await chooseUsername(username)
      return { status: 'saved' }
    } catch (error) {
      return getFailedSaveResult(getSignInErrorCode(error))
    }
  }

  const finishSaving = () => setIsSaving(false)

  return { isSaving, saveUsername, finishSaving }
}
