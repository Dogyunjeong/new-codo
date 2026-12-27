import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'

/** Asks first. After signing out, the root navigator shows the login screen. */
export const useSettingsLogOut = () => {
  const { signOut } = useAuth()
  const [isAskingToLogOut, setIsAskingToLogOut] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const askToLogOut = () => setIsAskingToLogOut(true)
  const stayLoggedIn = () => setIsAskingToLogOut(false)

  const logOut = async () => {
    setIsLoggingOut(true)
    // signOut never fails: it clears this phone's session even when Firebase can't be reached.
    await signOut()
  }

  return { isAskingToLogOut, isLoggingOut, askToLogOut, stayLoggedIn, logOut }
}
