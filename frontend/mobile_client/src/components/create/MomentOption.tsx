import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTextGrowth } from '../../hooks/useTextGrowth'
import { useThemedStyles } from '../../hooks/useThemedStyles'

/** Room for the longest word of an option, at the normal text size. */
const MIN_OPTION_WIDTH = 130

interface MomentOptionProps {
  emoji: string
  title: string
  hint: string
  isSelected: boolean
  isDisabled: boolean
  onPress: () => void
  testID: string
}

export const MomentOption: React.FC<MomentOptionProps> = ({
  emoji,
  title,
  hint,
  isSelected,
  isDisabled,
  onPress,
  testID,
}) => {
  const styles = useThemedStyles(createStyles)
  const textGrowth = useTextGrowth()

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      disabled={isDisabled}
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${hint}`}
      aria-checked={isSelected}
      aria-disabled={isDisabled}
      style={({ pressed }) => [
        styles.option,
        // Large text puts the two options below each other.
        { flexBasis: MIN_OPTION_WIDTH * textGrowth },
        isSelected && styles.selected,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>{hint}</Text>
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    option: {
      flexGrow: 1,
      flexShrink: 1,
      minHeight: 108,
      alignItems: 'center',
      justifyContent: 'center',
      padding: theme.spacing.sm,
      borderWidth: 2,
      borderColor: 'transparent',
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
    },
    selected: {
      borderColor: theme.colors.primary,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
    emoji: {
      marginBottom: theme.spacing.md,
      fontSize: 20,
      lineHeight: 24,
    },
    title: {
      ...theme.typography.body,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    hint: {
      ...theme.typography.caption,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
