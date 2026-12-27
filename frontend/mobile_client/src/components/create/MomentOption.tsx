import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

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
      flex: 1,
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
