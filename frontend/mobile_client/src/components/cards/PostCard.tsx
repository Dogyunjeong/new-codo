import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { getCardColors, getCardFrame } from './cardColors'

interface PostCardProps {
  header?: React.ReactNode
  /** The body. Without it there is no space for one either. */
  children?: React.ReactNode
  /** One row under a divider */
  actions?: React.ReactNode
  /** Other people's steps, as `StepQuote`s */
  quotes?: React.ReactNode
  /** For a card that is a post of its own, such as a step or a journey */
  accessibilityLabel?: string
  testID?: string
}

/** The white card of the feed, without its content. */
export const PostCard: React.FC<PostCardProps> = ({
  header,
  children,
  actions,
  quotes,
  accessibilityLabel,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View
      style={styles.card}
      role={accessibilityLabel ? 'article' : undefined}
      aria-label={accessibilityLabel}
      testID={testID}
    >
      {header}
      {children && <View style={styles.body}>{children}</View>}
      {actions && <View style={styles.actions}>{actions}</View>}
      {quotes && <View style={styles.quotes}>{quotes}</View>}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    card: getCardFrame(theme),
    body: {
      gap: theme.spacing.md,
      padding: theme.spacing.md,
    },
    // Wraps on a narrow phone, where large counts leave no room for the buttons.
    actions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.md,
      borderTopWidth: 1,
      borderTopColor: getCardColors(theme).divider,
    },
    quotes: {
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingBottom: theme.spacing.md,
    },
  })
