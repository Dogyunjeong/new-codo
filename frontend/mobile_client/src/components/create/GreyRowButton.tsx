import React, { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { FadingPressable } from './FadingPressable'
import { createGreyRowStyle } from './greyRowStyle'

interface GreyRowButtonProps {
  accessibilityLabel: string
  isDisabled: boolean
  onPress: () => void
  testID: string
  children: ReactNode
}

/** A grey row of the New Step form that opens a sheet to choose something. */
export const GreyRowButton: React.FC<GreyRowButtonProps> = ({
  accessibilityLabel,
  isDisabled,
  onPress,
  testID,
  children,
}) => {
  const styles = useThemedStyles(createStyles)

  return (
    <FadingPressable
      testID={testID}
      onPress={() => onPress()}
      isDisabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={styles.row}
    >
      {children}
    </FadingPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      ...createGreyRowStyle(theme),
      minHeight: 44,
      borderRadius: theme.borderRadius.lg,
    },
  })
