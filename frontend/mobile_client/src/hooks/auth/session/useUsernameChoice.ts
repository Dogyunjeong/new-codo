import type { Dispatch, SetStateAction } from 'react'
import { SignInError } from '../../../services/auth/SignInError'
import type { Session } from '../../../services/auth/types'
import { saveChosenUsername, withChosenUsername } from '../../../services/auth/usernameChoice'
import { AuthService } from '../../../services/AuthService'

interface UsernameChoiceParams {
  session: Session | null
  setSession: Dispatch<SetStateAction<Session | null>>
}

export const useUsernameChoice = ({ session, setSession }: UsernameChoiceParams) => {
  const chooseUsername = async (typedUsername: string) => {
    if (!session) {
      throw new SignInError('unknown')
    }

    if (!session.isProfileLoaded) {
      const loadedSession = await AuthService.getInstance().loadSession(session.firebaseUser)
      setSession(loadedSession)

      // The profile already had a username, only this device did not know it.
      if (loadedSession.isUsernameChosen) {
        return
      }
    }

    const username = await saveChosenUsername(session.firebaseUser.uid, typedUsername)

    setSession((currentSession) => {
      if (!currentSession) {
        return null
      }

      return withChosenUsername(currentSession, username)
    })
  }

  return { chooseUsername }
}
