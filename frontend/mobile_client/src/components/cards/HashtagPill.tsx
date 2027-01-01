import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from '../common/Pill'

interface HashtagPillProps {
  hashtag: string
  onPress?: () => void
}

export const HashtagPill: React.FC<HashtagPillProps> = ({ hashtag, onPress }) => {
  const styles = useThemedStyles(createStyles)

  return <Pill style={styles.hashtag} label={hashtag} onPress={onPress} />
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // A pressable pill is outlined by default; hashtags stay quiet gray tags.
    hashtag: {
      borderColor: 'transparent',
      backgroundColor: theme.colors.surfaceMuted,
    },
  })
