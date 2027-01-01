import { useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { SafetyService } from '../../services/SafetyService'

/**
 * Whom the signed-in person blocked, read again each time the screen comes back
 * into view. The services already leave blocked people out of what they load, but
 * Discover and Search keep what they loaded while someone is blocked on a screen
 * opened from them.
 */
export const useBlockedUserIds = (): ReadonlySet<string> => {
  const [blockedUserIds, setBlockedUserIds] = useState<ReadonlySet<string>>(new Set())

  const readBlockedUserIds = useCallback(() => {
    let isInView = true

    const saveBlockedUserIds = async () => {
      try {
        const blockedUsers = await SafetyService.getInstance().getBlockedUsers()

        if (isInView) {
          setBlockedUserIds(new Set(blockedUsers.map((blockedUser) => blockedUser.userId)))
        }
      } catch {
        // Keeps the ids read before. The next load leaves out blocked people anyway.
      }
    }

    void saveBlockedUserIds()

    return () => {
      isInView = false
    }
  }, [])

  useFocusEffect(readBlockedUserIds)

  return blockedUserIds
}
