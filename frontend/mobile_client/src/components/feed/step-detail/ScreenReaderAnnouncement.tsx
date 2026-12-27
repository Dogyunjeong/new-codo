import React from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import type { Announcement } from '../../../hooks/feed/step-detail/useScreenReaderAnnouncement'

interface ScreenReaderAnnouncementProps {
  announcement: Announcement
}

/** An invisible live region for the web; phones already announced the message themselves. */
export const ScreenReaderAnnouncement: React.FC<ScreenReaderAnnouncementProps> = ({
  announcement,
}) => {
  if (Platform.OS !== 'web') {
    return null
  }

  return (
    <View aria-live="polite" style={styles.hidden}>
      <Text key={announcement.id}>{announcement.message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  hidden: {
    position: 'absolute',
    width: 1,
    height: 1,
    overflow: 'hidden',
    opacity: 0,
  },
})
