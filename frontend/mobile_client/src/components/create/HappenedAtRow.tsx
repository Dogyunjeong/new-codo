import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'
import { GreyRowButton } from './GreyRowButton'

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
    <GreyRowButton
      testID={createTestIds.happenedAtButton}
      onPress={onPress}
      isDisabled={isDisabled}
      accessibilityLabel={`${question}, ${happenedAtLabel}`}
    >
      <Text style={styles.question}>{question}</Text>
      <Text style={styles.answer}>{happenedAtLabel}</Text>
      <FontAwesome6 name="chevron-right" size={12} color={theme.colors.primaryText} solid />
    </GreyRowButton>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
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
