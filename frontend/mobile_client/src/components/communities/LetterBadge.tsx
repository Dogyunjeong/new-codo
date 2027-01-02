import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface LetterBadgeProps {
  name: string
}

const BADGE_SIZE = 40

/** The first letter of an app's name, in place of its icon. The name itself belongs beside it. */
export const LetterBadge: React.FC<LetterBadgeProps> = ({ name }) => {
  const styles = useThemedStyles(createStyles)
  // Array.from keeps an emoji or other two-unit character whole.
  const [firstLetter = ''] = Array.from(name.trim())

  return (
    <View aria-hidden style={styles.badge}>
      <Text allowFontScaling={false} style={styles.letter}>
        {firstLetter.toUpperCase()}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    badge: {
      flexShrink: 0,
      width: BADGE_SIZE,
      height: BADGE_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.primary,
    },
    letter: {
      ...theme.typography.avatarInitials,
      color: theme.colors.onPrimary,
    },
  })
