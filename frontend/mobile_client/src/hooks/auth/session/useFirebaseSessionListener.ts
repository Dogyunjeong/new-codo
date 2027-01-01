import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth'
import { useEffect } from 'react'
import { isSignedIn } from '../../../services/auth/currentAccount'
import type { Session } from '../../../services/auth/types'
import { applySignUpUsername } from '../../../services/auth/usernameChoice'
import { AuthService } from '../../../services/AuthService'
import { getFirebaseAuth } from '../../../services/firebase/firebase.init'

/** All three functions have to stay the same, or the listener starts again. */
interface FirebaseSessionListenerParams {
  isSigningIn: () => boolean
  setSession: (session: Session | null) => void
  setIsLoading: (isLoading: boolean) => void
}

/** Restores the session of the last visit, and ends it when Firebase signs the person out. */
export const useFirebaseSessionListener = ({
  isSigningIn,
  setSession,
  setIsLoading,
}: FirebaseSessionListenerParams) => {
  useEffect(() => {
    const handleSignedOut = () => {
      setSession(null)

      if (!isSigningIn()) {
        setIsLoading(false)
      }
    }

    const handleSessionFound = async (foundFirebaseUser: FirebaseUser) => {
      const restoredSession = await AuthService.getInstance().restoreSession(foundFirebaseUser)

      // Signed out meanwhile: Firebase reports that in a call of its own.
      if (!restoredSession) {
        return
      }

      const sessionWithUsername = await applySignUpUsername(restoredSession)

      if (!isSignedIn(foundFirebaseUser.uid)) {
        return
      }

      setSession(sessionWithUsername)
      setIsLoading(false)
    }

    return onAuthStateChanged(getFirebaseAuth(), (changedFirebaseUser) => {
      if (!changedFirebaseUser) {
        handleSignedOut()
        return
      }

      // Firebase also reports accounts that useSignInMethods is signing in. Loading
      // the profile here too would create it before the name is known.
      if (isSigningIn()) {
        return
      }

      handleSessionFound(changedFirebaseUser)
    })
  }, [isSigningIn, setSession, setIsLoading])
}
