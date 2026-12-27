import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import { checkEmail, checkName, checkNewPassword, checkUsername } from './authFieldChecks'
import { useAuthEmail } from './useAuthEmail'
import { useAuthRequest } from './useAuthRequest'
import { useFieldErrors } from './useFieldErrors'
import { useProviderSignIn } from './useProviderSignIn'

const SIGN_UP_FIELD_NAMES = ['name', 'username', 'email', 'password'] as const

export type SignUpFieldName = (typeof SIGN_UP_FIELD_NAMES)[number]

const SIGN_UP_FIELD_CHECKS = {
  name: checkName,
  username: checkUsername,
  email: checkEmail,
  password: checkNewPassword,
}

export const useSignUpForm = () => {
  const { signUpWithEmail } = useAuth()
  const { email, setEmail } = useAuthEmail()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const authRequest = useAuthRequest()
  const { runningRequest, messageKey, setMessageKey, clearMessage, runAuthRequest } = authRequest
  const { fieldErrorKeys, registerInput, focusField, setFieldError, showFieldErrors } =
    useFieldErrors(SIGN_UP_FIELD_NAMES)
  const providerSignIn = useProviderSignIn({
    authRequest,
    offlineMessageKey: 'auth.messages.signUpOffline',
  })

  const values: Record<SignUpFieldName, string> = { name, username, email, password }
  const setValue: Record<SignUpFieldName, (text: string) => void> = {
    name: setName,
    username: setUsername,
    email: setEmail,
    password: setPassword,
  }

  const changeField = (fieldName: SignUpFieldName) => (text: string) => {
    setValue[fieldName](text)
    setFieldError(fieldName, undefined)
  }

  /** An empty field is not wrong before the person presses Sign Up. */
  const checkFieldOnBlur = (fieldName: SignUpFieldName) => () => {
    const value = values[fieldName]
    const errorKey = SIGN_UP_FIELD_CHECKS[fieldName](value)

    // Without an error, one from the server, such as a taken username, has to stay.
    if (value.length === 0 || !errorKey) {
      return
    }

    setFieldError(fieldName, errorKey)
  }

  const showSignUpError = (errorCode: SignInErrorCode) => {
    switch (errorCode) {
      case 'usernameTaken':
        showFieldErrors({ username: 'auth.fieldErrors.usernameTaken' })
        return
      case 'usernameNotAllowed':
        showFieldErrors({ username: 'auth.fieldErrors.usernameNotAllowed' })
        return
      case 'emailInUse':
        showFieldErrors({ email: 'auth.fieldErrors.emailInUse' })
        return
      case 'invalidEmail':
        showFieldErrors({ email: 'auth.fieldErrors.emailInvalid' })
        return
      case 'weakPassword':
        showFieldErrors({ password: 'auth.fieldErrors.passwordTooWeak' })
        return
      case 'offline':
        setMessageKey('auth.messages.signUpOffline')
        return
      case 'tooManyAttempts':
        setMessageKey('auth.messages.tooManyAttempts')
        return
      default:
        setMessageKey('auth.messages.signUpFailed')
    }
  }

  const submit = () => {
    const hasFieldErrors = showFieldErrors({
      name: checkName(name),
      username: checkUsername(username),
      email: checkEmail(email),
      password: checkNewPassword(password),
    })

    if (hasFieldErrors) {
      clearMessage()
      return
    }

    runAuthRequest({
      name: 'email',
      send: () =>
        signUpWithEmail({
          email: email.trim(),
          password,
          displayName: name.trim(),
          username: username.trim(),
        }),
      onFailed: showSignUpError,
    })
  }

  return {
    values,
    changeField,
    checkFieldOnBlur,
    fieldErrorKeys,
    isEmailInUse: fieldErrorKeys.email === 'auth.fieldErrors.emailInUse',
    registerInput,
    focusField,
    messageKey,
    isBusy: runningRequest !== undefined,
    isSigningUpWithEmail: runningRequest === 'email',
    submit,
    ...providerSignIn,
  }
}
