import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import { checkEmail } from './authFieldChecks'
import { useAuthEmail } from './useAuthEmail'
import { AuthMessageKey, getSignInErrorCode } from './useAuthRequest'
import { useFieldErrors } from './useFieldErrors'
import { useResendCooldown } from './useResendCooldown'

const FORGOT_PASSWORD_FIELD_NAMES = ['email'] as const

const getSendErrorMessageKey = (errorCode: SignInErrorCode): AuthMessageKey => {
  if (errorCode === 'tooManyAttempts') {
    return 'auth.messages.tooManyAttempts'
  }

  return 'auth.messages.resetLinkFailed'
}

export const useForgotPasswordForm = () => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { sendPasswordReset } = useAuth()
  const { email, setEmail } = useAuthEmail()
  const [isSending, setIsSending] = useState(false)
  const [sentToEmail, setSentToEmail] = useState<string>()
  const [messageKey, setMessageKey] = useState<AuthMessageKey>()
  const { fieldErrorKeys, registerInput, setFieldError, showFieldErrors } = useFieldErrors(
    FORGOT_PASSWORD_FIELD_NAMES
  )
  const { isCoolingDown, startCooldown } = useResendCooldown()

  const changeEmail = (text: string) => {
    setEmail(text)
    setFieldError('email', undefined)
  }

  /** Returns the error code when the link could not be sent. */
  const sendLinkTo = async (address: string): Promise<SignInErrorCode | undefined> => {
    setIsSending(true)

    try {
      await sendPasswordReset(address)
      startCooldown()
      return undefined
    } catch (error) {
      return getSignInErrorCode(error)
    } finally {
      setIsSending(false)
    }
  }

  const submit = async () => {
    setMessageKey(undefined)

    if (isSending || showFieldErrors({ email: checkEmail(email) })) {
      return
    }

    const address = email.trim()
    const errorCode = await sendLinkTo(address)

    if (!errorCode) {
      setSentToEmail(address)
      return
    }

    if (errorCode === 'invalidEmail') {
      showFieldErrors({ email: 'auth.fieldErrors.emailInvalid' })
      return
    }

    setMessageKey(getSendErrorMessageKey(errorCode))
  }

  const resend = async () => {
    if (!sentToEmail) {
      return
    }

    const errorCode = await sendLinkTo(sentToEmail)

    if (errorCode) {
      showToast({ message: t(getSendErrorMessageKey(errorCode)), variant: 'error' })
      return
    }

    showToast({ message: t('auth.forgotPassword.resent'), variant: 'success' })
  }

  return {
    email,
    changeEmail,
    emailErrorKey: fieldErrorKeys.email,
    registerInput,
    messageKey,
    isSending,
    sentToEmail,
    isResendDisabled: isSending || isCoolingDown,
    submit,
    resend,
  }
}
