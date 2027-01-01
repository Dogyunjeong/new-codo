import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AuthTextLink } from './AuthTextLink'

interface AuthSwitchLineProps {
  question: string
  linkTitle: string
  onLinkPress: () => void
  disabled: boolean
  linkTestID: string
}

/** The line at the bottom of login and sign-up that leads to the other one. */
export const AuthSwitchLine: React.FC<AuthSwitchLineProps> = ({
  question,
  linkTitle,
  onLinkPress,
  disabled,
  linkTestID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.line}>
      <Text style={styles.question}>{question}</Text>
      <AuthTextLink
        testID={linkTestID}
        title={linkTitle}
        onPress={onLinkPress}
        disabled={disabled}
        style={styles.link}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    line: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      // Pushes the line to the bottom of a screen with room to spare.
      marginTop: 'auto',
    },
    question: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
    link: {
      paddingHorizontal: theme.spacing.sm,
    },
  })
