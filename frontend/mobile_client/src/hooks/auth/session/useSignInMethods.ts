import { useCallback, useRef } from 'react'
import { isSignedIn } from '../../../services/auth/currentAccount'
import { SignInError } from '../../../services/auth/SignInError'
import type { Session, SignUpData } from '../../../services/auth/types'
import { applySignUpUsername, assertUsernameAvailable } from '../../../services/auth/usernameChoice'
import { AuthService } from '../../../services/AuthService'

interface SignInMethodsParams {
  setSession: (session: Session) => void
  setIsLoading: (isLoading: boolean) => void
}

/** Every way to sign in or up. Each resolves once the profile is loaded. */
export const useSignInMethods = ({ setSession, setIsLoading }: SignInMethodsParams) => {
  const runningSignInCountRef = useRef(0)
  const authService = AuthService.getInstance()

  const isSigningIn = useCallback(() => runningSignInCountRef.current > 0, [])

  const runSignIn = async (signIn: () => Promise<Session>) => {
    runningSignInCountRef.current += 1
    setIsLoading(true)

    try {
      const newSession = await applySignUpUsername(await signIn())

      if (!isSignedIn(newSession.firebaseUser.uid)) {
        throw new SignInError('cancelled')
      }

      setSession(newSession)
    } finally {
      runningSignInCountRef.current -= 1
      setIsLoading(false)
    }
  }

  const signInWithEmail = (email: string, password: string) =>
    runSignIn(() => authService.signInWithEmail(email, password))

  const signUpWithEmail = (signUpData: SignUpData) =>
    runSignIn(async () => {
      await assertUsernameAvailable(signUpData.username)

      return authService.signUpWithEmail(signUpData)
    })

  const signInWithGoogle = () => runSignIn(() => authService.signInWithGoogle())

  const signInWithApple = () => runSignIn(() => authService.signInWithApple())

  return { isSigningIn, signInWithEmail, signUpWithEmail, signInWithGoogle, signInWithApple }
}
