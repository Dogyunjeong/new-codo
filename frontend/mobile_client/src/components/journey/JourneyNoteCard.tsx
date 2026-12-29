import React, { type PropsWithChildren } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import type { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { PostCard } from '../cards/PostCard'

interface JourneyNoteCardProps {
  title: string
  message?: string
  testID?: string
}

/** A card with a few words from the app instead of a step, and below them what a person can do. */
export const JourneyNoteCard: React.FC<PropsWithChildren<JourneyNoteCardProps>> = ({
  title,
  message,
  testID,
  children,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <PostCard testID={testID}>
      <View style={styles.words}>
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        {!!message && <Text style={styles.message}>{message}</Text>}
      </View>
      {children}
    </PostCard>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    words: {
      gap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.question,
      color: theme.colors.primaryText,
    },
    message: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
  })
