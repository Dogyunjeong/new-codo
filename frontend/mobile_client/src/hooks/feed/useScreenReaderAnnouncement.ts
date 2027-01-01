import { useCallback, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'

export interface Announcement {
  id: number
  message: string
}

const announceOnPhone = (message: string) =>
  // Queued, because VoiceOver drops an announcement when the focus moves right after it.
  AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true })

/**
 * Announces a message to screen readers. Browsers have no call for it, so there
 * `ScreenReaderAnnouncement` must render the returned announcement.
 */
export const useScreenReaderAnnouncement = () => {
  const [announcement, setAnnouncement] = useState<Announcement>({ id: 0, message: '' })

  const announce = useCallback((message: string) => {
    if (Platform.OS !== 'web') {
      announceOnPhone(message)
      return
    }

    // A new id makes the browser read the same message again.
    setAnnouncement(({ id }) => ({ id: id + 1, message }))
  }, [])

  return { announcement, announce }
}
