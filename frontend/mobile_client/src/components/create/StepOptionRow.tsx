import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface StepOptionRowProps {
  question: string
  /** What is chosen now, or what a tap offers */
  answer: string
  isDisabled: boolean
  onPress: () => void
  testID: string
}

/** One optional question of a step. A tap opens the sheet that answers it. */
export const StepOptionRow: React.FC<StepOptionRowProps> = ({
  question,
  answer,
  isDisabled,
  onPress,
  testID,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <Pressable
      testID={testID}
      onPress={() => onPress()}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={`${question}, ${answer}`}
      aria-disabled={isDisabled}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      <Text style={styles.question}>{question}</Text>
      <Text style={styles.answer}>{answer}</Text>
      <FontAwesome6 name="chevron-right" size={12} color={theme.colors.secondaryText} solid />
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 52,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xs,
    },
    pressed: {
      opacity: 0.7,
    },
    disabled: {
      opacity: 0.5,
    },
    question: {
      ...theme.typography.body,
      flex: 1,
      color: theme.colors.primaryText,
    },
    answer: {
      ...theme.typography.body,
      flexShrink: 1,
      textAlign: 'right',
      color: theme.colors.secondaryText,
    },
  })
