import { useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { checkUsername, FieldErrorKey } from './authFieldChecks'
import { useFieldErrors } from './useFieldErrors'
import { getFailedSaveResult } from './useSaveUsername'

const USERNAME_FIELD_NAMES = ['username'] as const

/** The field for a username of one's own. One that could not be saved at sign-up waits in it. */
export const useTypedUsernameField = () => {
  const { failedSignUpUsername } = useAuth()
  const { fieldErrorKeys, registerInput, setFieldError, clearFieldErrors, showFieldErrors } =
    useFieldErrors(USERNAME_FIELD_NAMES)
  const [failedSignUpSave] = useState(
    failedSignUpUsername && getFailedSaveResult(failedSignUpUsername.code)
  )
  const [typedUsername, setTypedUsername] = useState(failedSignUpUsername?.username ?? '')

  useEffect(() => {
    if (failedSignUpSave?.status === 'refused') {
      setFieldError('username', failedSignUpSave.usernameErrorKey)
    }
  }, [failedSignUpSave, setFieldError])

  const changeTypedUsername = (text: string) => {
    setTypedUsername(text)
    setFieldError('username', undefined)
  }

  /** Shows the error and moves the focus to the field. */
  const showError = (usernameErrorKey: FieldErrorKey) =>
    showFieldErrors({ username: usernameErrorKey })

  /** Checks the typed username, shows what is wrong with it and says if there was anything. */
  const showMistake = (): boolean => showFieldErrors({ username: checkUsername(typedUsername) })

  return {
    typedUsername,
    fillIn: setTypedUsername,
    changeTypedUsername,
    usernameErrorKey: fieldErrorKeys.username,
    registerInput,
    clearError: clearFieldErrors,
    showError,
    showMistake,
    /** Saving at sign-up failed for a reason that is not the username itself. */
    hasSignUpSaveFailed: failedSignUpSave?.status === 'failed',
  }
}
