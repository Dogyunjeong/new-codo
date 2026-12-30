import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { Button } from '../../common/Button'
import { journeyTestIds } from '../journeyTestIds'

interface JourneySubmitButtonProps {
  title: string
  isDisabled: boolean
  onPress: () => void
}

/** Create or Save in the header: 36pt high, and grey while it is disabled. */
export const JourneySubmitButton: React.FC<JourneySubmitButtonProps> = ({
  title,
  isDisabled,
  onPress,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <Button
      testID={journeyTestIds.form.submitButton}
      title={title}
      size="small"
      disabled={isDisabled}
      onPress={onPress}
      style={[styles.button, isDisabled && styles.disabledButton]}
      textStyle={isDisabled && styles.disabledTitle}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      minHeight: 36,
      paddingHorizontal: 15,
    },
    disabledButton: {
      backgroundColor: theme.colors.surfaceMuted,
      opacity: 0.6,
    },
    disabledTitle: {
      color: theme.colors.primaryText,
    },
  })
