import type { User as FirebaseUser } from 'firebase/auth'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '../../components/common/Toast'
import { useAuth } from '../../contexts/AuthContext'
import {
  confirmIdentity,
  ConfirmedIdentity,
  IdentityMethod,
  IdentityProof,
  isLinkedToApple,
} from '../../services/auth/identityConfirmation'
import { canLoginBeGone } from '../../services/auth/loginExistence'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import { checkExistingPassword } from '../auth/authFieldChecks'
import { getSignInErrorCode } from '../auth/useAuthRequest'
import { useFieldErrors } from '../auth/useFieldErrors'
import { waitForIosModalTransition } from '../create/waitForIosModalTransition'
import {
  DeleteAccountMessageKey,
  getIdentityMessageKey,
  getPasswordErrorKey,
} from './deleteAccountMessages'
import { useAccountDeletedNotice } from './useAccountDeletedNotice'

const IDENTITY_FIELD_NAMES = ['password'] as const

interface IdentityConfirmationOptions {
  firebaseUser: FirebaseUser
  onConfirmed: (confirmedIdentity: ConfirmedIdentity) => void
  onMessageChange: (messageKey: DeleteAccountMessageKey | undefined) => void
}

/** Signs the person in again with their password, Google or Apple. */
export const useIdentityConfirmation = ({
  firebaseUser,
  onConfirmed,
  onMessageChange,
}: IdentityConfirmationOptions) => {
  const { t } = useTranslation()
  const { showToast } = useToast()
  const { leaveIfLoginIsGone } = useAuth()
  const showAccountDeleted = useAccountDeletedNotice()
  const [password, setPassword] = useState('')
  const [runningMethod, setRunningMethod] = useState<IdentityMethod>()
  const { fieldErrorKeys, registerInput, setFieldError, showFieldErrors } =
    useFieldErrors(IDENTITY_FIELD_NAMES)

  const changePassword = (text: string) => {
    setPassword(text)
    setFieldError('password', undefined)
  }

  const showError = (errorCode: SignInErrorCode, method: IdentityMethod) => {
    const passwordErrorKey = getPasswordErrorKey(errorCode, method)

    if (passwordErrorKey) {
      showFieldErrors({ password: passwordErrorKey })
      return
    }

    onMessageChange(getIdentityMessageKey(errorCode, method))
  }

  /** Returns whether the login still exists. Otherwise the login screen shows, with a message. */
  const canTryAgain = async (errorCode: SignInErrorCode): Promise<boolean> => {
    if (!canLoginBeGone(errorCode)) {
      return true
    }

    const login = await leaveIfLoginIsGone(firebaseUser)

    if (login === 'exists') {
      return true
    }

    if (login === 'signedOut') {
      showToast({ message: t('profile.deleteAccount.signedOut') })
      return false
    }

    // Whether the earlier try ended the access to Apple is no longer known.
    showAccountDeleted({ isAppleAccessLeft: isLinkedToApple(firebaseUser) })
    return false
  }

  const confirm = async (proof: IdentityProof) => {
    if (runningMethod) {
      return
    }

    setRunningMethod(proof.method)
    onMessageChange(undefined)

    try {
      const confirmedIdentity = await confirmIdentity(firebaseUser, proof)

      // Google's and Apple's own window is still closing, and a dialog opens next.
      if (proof.method !== 'password') {
        await waitForIosModalTransition()
      }

      setPassword('')
      onConfirmed(confirmedIdentity)
    } catch (error) {
      const errorCode = getSignInErrorCode(error)

      if (await canTryAgain(errorCode)) {
        showError(errorCode, proof.method)
      }
    } finally {
      setRunningMethod(undefined)
    }
  }

  const confirmWithPassword = () => {
    if (showFieldErrors({ password: checkExistingPassword(password) })) {
      onMessageChange(undefined)
      return
    }

    confirm({ method: 'password', password })
  }

  return {
    password,
    changePassword,
    passwordErrorKey: fieldErrorKeys.password,
    registerPasswordInput: registerInput('password'),
    runningMethod,
    confirmWithPassword,
    confirmWithGoogle: () => confirm({ method: 'google' }),
    confirmWithApple: () => confirm({ method: 'apple' }),
  }
}
