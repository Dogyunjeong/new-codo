import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { HashtagPill } from './HashtagPill'

interface StepHashtagsProps {
  hashtags: string[]
  onHashtagPress?: (hashtag: string) => void
}

export const StepHashtags: React.FC<StepHashtagsProps> = ({ hashtags, onHashtagPress }) => {
  const styles = useThemedStyles(createStyles)

  if (hashtags.length === 0) {
    return null
  }

  return (
    <View style={styles.hashtags}>
      {hashtags.map((hashtag) => (
        <HashtagPill
          key={hashtag}
          hashtag={hashtag}
          onPress={onHashtagPress && (() => onHashtagPress(hashtag))}
        />
      ))}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    hashtags: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
  })
