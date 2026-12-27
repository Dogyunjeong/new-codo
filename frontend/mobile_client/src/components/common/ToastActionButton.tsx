import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from './Button'

interface ToastActionButtonProps {
  title: string
  accessibilityLabel?: string
  isDisabled: boolean
  onPress: () => void
  testID: string
}

/** The button at the end of a toast's message. */
export const ToastActionButton: React.FC<ToastActionButtonProps> = ({
  title,
  accessibilityLabel,
  isDisabled,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Button
      testID={testID}
      title={title}
      accessibilityLabel={accessibilityLabel}
      variant="ghost"
      disabled={isDisabled}
      onPress={onPress}
      style={styles.button}
      textStyle={styles.title}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      paddingHorizontal: theme.spacing.sm,
    },
    title: {
      color: theme.colors.onPrimary,
    },
  })
