import { Dispatch, SetStateAction, useEffect } from 'react'
import { shouldLoadProfileAgain } from '../../../services/auth/sessionStatus'
import type { Session } from '../../../services/auth/types'
import { AuthService } from '../../../services/AuthService'

/** Firebase reports no reconnect, so a session without its profile asks again after this time. */
const PROFILE_RETRY_DELAY_MS = 10_000

interface MissingProfileRetryParams {
  session: Session | null
  setSession: Dispatch<SetStateAction<Session | null>>
  isDeletingAccount: boolean
}

/** Loads the profile of a session that was restored without one, until it works. */
export const useMissingProfileRetry = ({
  session,
  setSession,
  isDeletingAccount,
}: MissingProfileRetryParams) => {
  // A failed try sets a new session object, which starts the next wait.
  useEffect(() => {
    if (!session || !shouldLoadProfileAgain(session, isDeletingAccount)) {
      return
    }

    const loadMissingProfile = async () => {
      const loadedSession = await AuthService.getInstance()
        .loadSession(session.firebaseUser)
        .catch(() => session)

      setSession((currentSession) => {
        // Changed or signed out meanwhile.
        if (currentSession !== session) {
          return currentSession
        }

        return { ...loadedSession, failedSignUpUsername: session.failedSignUpUsername }
      })
    }

    const retryTimer = setTimeout(loadMissingProfile, PROFILE_RETRY_DELAY_MS)

    return () => clearTimeout(retryTimer)
  }, [session, setSession, isDeletingAccount])
}
