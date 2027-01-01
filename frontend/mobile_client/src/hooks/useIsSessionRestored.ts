import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

/**
 * `isLoading` also turns true during every sign-in and sign-out. Only the first
 * wait may replace the screens: unmounting the login form while it submits
 * would lose what the person typed.
 */
export const useIsSessionRestored = () => {
  const { isLoading } = useAuth()
  const [isSessionRestored, setIsSessionRestored] = useState(false)

  useEffect(() => {
    if (!isLoading) {
      setIsSessionRestored(true)
    }
  }, [isLoading])

  return isSessionRestored
}
