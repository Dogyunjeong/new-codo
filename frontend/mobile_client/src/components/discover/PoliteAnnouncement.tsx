import React, { useEffect } from 'react'
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native'

interface PoliteAnnouncementProps {
  /** Keep the component mounted and change the message: screen readers read out the change. */
  message: string
}

/** Tells screen readers about a result that others see on the screen. */
export const PoliteAnnouncement: React.FC<PoliteAnnouncementProps> = ({ message }) => {
  useEffect(() => {
    // Browsers have no way to announce a text directly; they read out the live region below.
    if (Platform.OS !== 'web' && message) {
      AccessibilityInfo.announceForAccessibility(message)
    }
  }, [message])

  // Phones would let a screen reader stop on this invisible text.
  if (Platform.OS !== 'web') {
    return null
  }

  return (
    <Text aria-live="polite" style={styles.hiddenText}>
      {message}
    </Text>
  )
}

const styles = StyleSheet.create({
  hiddenText: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
})
