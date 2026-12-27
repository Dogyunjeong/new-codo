import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import { checkEmail, checkExistingPassword } from './authFieldChecks'
import { useAuthEmail } from './useAuthEmail'
import { useAuthRequest } from './useAuthRequest'
import { useFieldErrors } from './useFieldErrors'
import { useProviderSignIn } from './useProviderSignIn'

const LOGIN_FIELD_NAMES = ['email', 'password'] as const

export const useLoginForm = () => {
  const { signInWithEmail } = useAuth()
  const { email, setEmail } = useAuthEmail()
  const [password, setPassword] = useState('')
  const authRequest = useAuthRequest()
  const { runningRequest, messageKey, setMessageKey, clearMessage, runAuthRequest } = authRequest
  const {
    fieldErrorKeys,
    registerInput,
    focusField,
    setFieldError,
    clearFieldErrors,
    showFieldErrors,
  } = useFieldErrors(LOGIN_FIELD_NAMES)
  const providerSignIn = useProviderSignIn({ authRequest, offlineMessageKey: 'auth.messages.logInOffline' })

  // This screen stays open under sign-up and forgot password, where the email
  // can change, so its errors may be out of date when the person comes back.
  useFocusEffect(
    useCallback(
      () => () => {
        clearFieldErrors()
        clearMessage()
      },
      [clearFieldErrors, clearMessage]
    )
  )

  const changeEmail = (text: string) => {
    setEmail(text)
    setFieldError('email', undefined)
  }

  const changePassword = (text: string) => {
    setPassword(text)
    setFieldError('password', undefined)
  }

  const showLoginError = (errorCode: SignInErrorCode) => {
    switch (errorCode) {
      case 'invalidEmail':
        showFieldErrors({ email: 'auth.fieldErrors.emailInvalid' })
        return
      case 'wrongCredentials':
        setMessageKey('auth.messages.wrongCredentials')
        return
      case 'offline':
        setMessageKey('auth.messages.logInOffline')
        return
      case 'tooManyAttempts':
        setMessageKey('auth.messages.tooManyAttempts')
        return
      default:
        setMessageKey('auth.messages.logInFailed')
    }
  }

  const submit = () => {
    const hasFieldErrors = showFieldErrors({
      email: checkEmail(email),
      password: checkExistingPassword(password),
    })

    if (hasFieldErrors) {
      clearMessage()
      return
    }

    runAuthRequest({
      name: 'email',
      send: () => signInWithEmail(email.trim(), password),
      onFailed: showLoginError,
    })
  }

  return {
    email,
    password,
    changeEmail,
    changePassword,
    fieldErrorKeys,
    registerInput,
    focusPassword: () => focusField('password'),
    messageKey,
    isBusy: runningRequest !== undefined,
    isLoggingInWithEmail: runningRequest === 'email',
    submit,
    ...providerSignIn,
  }
}
