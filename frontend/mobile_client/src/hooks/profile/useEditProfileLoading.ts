import type { UserProfile } from '@base/shared-types'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { ProfileService } from '../../services/ProfileService'

/** Loads the signed-in person's stored profile, which holds more than AuthContext does. */
export const useEditProfileLoading = () => {
  const { user } = useAuth()
  const userId = user?.userId
  const [profile, setProfile] = useState<UserProfile>()
  const [hasFailed, setHasFailed] = useState(false)
  const [attempt, setAttempt] = useState(1)

  useEffect(() => {
    if (!userId) {
      return
    }

    let isOutdated = false

    const loadProfile = async () => {
      const loadedProfile = await ProfileService.getInstance()
        .getProfile(userId)
        .catch(() => null)

      if (isOutdated) {
        return
      }

      setProfile(loadedProfile ?? undefined)
      setHasFailed(!loadedProfile)
    }

    loadProfile()

    return () => {
      isOutdated = true
    }
  }, [userId, attempt])

  const retry = useCallback(() => {
    setHasFailed(false)
    setAttempt((previousAttempt) => previousAttempt + 1)
  }, [])

  return { profile, hasFailed, retry }
}
