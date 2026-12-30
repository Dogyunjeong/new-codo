import { useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

/**
 * Reads a message aloud with VoiceOver each time it changes. iOS only: Android and
 * the web announce it through `aria-live`, which iOS lacks.
 * With a delay, only the last of several quick changes is read.
 */
export const useIosAnnouncement = (message: string | null, delayMs = 0) => {
  useEffect(() => {
    if (Platform.OS !== 'ios' || !message) {
      return
    }

    const announcementTimer = setTimeout(
      () => AccessibilityInfo.announceForAccessibility(message),
      delayMs
    )

    return () => clearTimeout(announcementTimer)
  }, [message, delayMs])
}
