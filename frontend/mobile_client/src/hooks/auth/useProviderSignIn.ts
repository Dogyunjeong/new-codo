import { useAuth } from '../../contexts/AuthContext'
import type { SignInErrorCode } from '../../services/auth/SignInError'
import type { AuthMessageKey, useAuthRequest } from './useAuthRequest'

interface ProviderSignInParams {
  authRequest: ReturnType<typeof useAuthRequest>
  /** Login and sign-up word this differently. */
  offlineMessageKey: AuthMessageKey
}

export interface ProviderSignIn {
  continueWithGoogle: () => void
  continueWithApple: () => void
}

/** Google and Apple work the same on login and sign-up: both create an account when there is none. */
export const useProviderSignIn = ({
  authRequest,
  offlineMessageKey,
}: ProviderSignInParams): ProviderSignIn => {
  const { signInWithGoogle, signInWithApple } = useAuth()
  const { runAuthRequest, setMessageKey } = authRequest

  const getMessageKey = (
    errorCode: SignInErrorCode,
    failedMessageKey: AuthMessageKey
  ): AuthMessageKey => {
    switch (errorCode) {
      case 'offline':
        return offlineMessageKey
      case 'tooManyAttempts':
        return 'auth.messages.tooManyAttempts'
      case 'emailInUse':
        return 'auth.messages.providerEmailInUse'
      default:
        return failedMessageKey
    }
  }

  const continueWithGoogle = () =>
    runAuthRequest({
      name: 'google',
      send: signInWithGoogle,
      onFailed: (errorCode) =>
        setMessageKey(getMessageKey(errorCode, 'auth.messages.googleFailed')),
    })

  const continueWithApple = () =>
    runAuthRequest({
      name: 'apple',
      send: signInWithApple,
      onFailed: (errorCode) => setMessageKey(getMessageKey(errorCode, 'auth.messages.appleFailed')),
    })

  return { continueWithGoogle, continueWithApple }
}
