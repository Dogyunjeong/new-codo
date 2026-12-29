import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'

interface HappenedAtRowProps {
  happenedAtLabel: string
  isDisabled: boolean
  onPress: () => void
}

/** Shows the day the step happened. A tap opens the sheet to pick another one. */
export const HappenedAtRow: React.FC<HappenedAtRowProps> = ({
  happenedAtLabel,
  isDisabled,
  onPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const question = t('stepDate.question')

  return (
    <Pressable
      testID={createTestIds.happenedAtButton}
      onPress={() => onPress()}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={`${question}, ${happenedAtLabel}`}
      aria-disabled={isDisabled}
      style={({ pressed }) => [
        styles.row,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
      ]}
    >
      <Text style={styles.question}>{question}</Text>
      <Text style={styles.answer}>{happenedAtLabel}</Text>
      <FontAwesome6 name="chevron-right" size={12} color={theme.colors.primaryText} solid />
    </Pressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      minHeight: 44,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.surface,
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
