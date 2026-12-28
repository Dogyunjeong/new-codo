import React from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { MomentBend } from './MomentBend'

/** Room for the bend and the title on one line, at the normal text size. */
const ONE_LINE_WIDTH = 130

interface MomentOptionProps {
  moment: 'up' | 'down'
  title: string
  isSelected: boolean
  isDisabled: boolean
  onPress: () => void
  testID: string
}

export const MomentOption: React.FC<MomentOptionProps> = ({
  moment,
  title,
  isSelected,
  isDisabled,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)
  const { fontScale } = useWindowDimensions()

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      disabled={isDisabled}
      accessibilityRole="radio"
      accessibilityLabel={title}
      aria-checked={isSelected}
      aria-disabled={isDisabled}
      style={({ pressed }) => [
        styles.option,
        // Large text puts the two options below each other.
        { flexBasis: ONE_LINE_WIDTH * fontScale },
        isSelected && styles.selected,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      <MomentBend moment={moment} />
      <Text style={[styles.title, isSelected && styles.selectedTitle]}>{title}</Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    option: {
      flexGrow: 1,
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      paddingHorizontal: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
    },
    // The padding makes up for the thicker border, so nothing moves.
    selected: {
      paddingHorizontal: theme.spacing.md - 1,
      borderWidth: 2,
      borderColor: theme.colors.primary,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
    title: {
      ...theme.typography.body,
      flexShrink: 1,
      color: theme.colors.primaryText,
    },
    selectedTitle: {
      fontFamily: fontFamilies.medium,
    },
  })
