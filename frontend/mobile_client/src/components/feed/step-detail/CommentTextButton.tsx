import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'

interface CommentTextButtonProps {
  title: string
  accessibilityLabel: string
  onPress: () => void
  testID: string
}

/** A small word under a comment, such as "Reply", in a 44pt press area. */
export const CommentTextButton: React.FC<CommentTextButtonProps> = ({
  title,
  accessibilityLabel,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Button
      variant="ghost"
      size="small"
      title={title}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.button}
      textStyle={styles.buttonText}
      testID={testID}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: theme.spacing.sm,
      // The shared button's border would push the label 1px to the right.
      borderWidth: 0,
    },
    buttonText: {
      fontSize: theme.typography.caption.fontSize,
      lineHeight: theme.typography.caption.lineHeight,
    },
  })
