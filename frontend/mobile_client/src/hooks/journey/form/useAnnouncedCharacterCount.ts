import { useEffect } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

const TYPING_PAUSE_MS = 1000

/**
 * iOS has no live regions, so there VoiceOver is told the count when the typing
 * pauses. Android and the web read it from the counter's `aria-live`.
 */
export const useAnnouncedCharacterCount = (announcement: string, isAnnounced: boolean) => {
  useEffect(() => {
    if (Platform.OS !== 'ios' || !isAnnounced) {
      return
    }

    const timer = setTimeout(
      () => AccessibilityInfo.announceForAccessibility(announcement),
      TYPING_PAUSE_MS
    )

    return () => clearTimeout(timer)
  }, [announcement, isAnnounced])
}
