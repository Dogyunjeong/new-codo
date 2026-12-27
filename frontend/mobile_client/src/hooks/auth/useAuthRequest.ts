import type { ParseKeys } from 'i18next'
import { useCallback, useState } from 'react'
import { SignInError, SignInErrorCode } from '../../services/auth/SignInError'

export type AuthMessageKey = Extract<ParseKeys, `auth.messages.${string}`>

export type AuthRequestName = 'email' | 'google' | 'apple'

interface AuthRequest {
  name: AuthRequestName
  send: () => Promise<void>
  /** Not called when the person closed the Google or Apple window. */
  onFailed: (errorCode: SignInErrorCode) => void
}

export const getSignInErrorCode = (error: unknown): SignInErrorCode => {
  if (error instanceof SignInError) {
    return error.code
  }

  return 'unknown'
}

/** Runs one sign-in or sign-up at a time and holds the message for the box above the fields. */
export const useAuthRequest = () => {
  const [runningRequest, setRunningRequest] = useState<AuthRequestName>()
  const [messageKey, setMessageKey] = useState<AuthMessageKey>()

  const clearMessage = useCallback(() => setMessageKey(undefined), [])

  const runAuthRequest = async ({ name, send, onFailed }: AuthRequest) => {
    if (runningRequest) {
      return
    }

    setRunningRequest(name)
    clearMessage()

    try {
      // After a success the app replaces this screen, so its buttons stay off until then.
      await send()
    } catch (error) {
      const errorCode = getSignInErrorCode(error)
      setRunningRequest(undefined)

      if (errorCode === 'cancelled') {
        return
      }

      onFailed(errorCode)
    }
  }

  return { runningRequest, messageKey, setMessageKey, clearMessage, runAuthRequest }
}
