import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from './CardPressable'

type StepTextSize = 'medium' | 'large' | 'xlarge'

interface StepContentProps {
  content: string
  onPress?: () => void
  /** `large` for a step among others on the open line, `xlarge` for a step on its own screen */
  textSize?: StepTextSize
}

export const StepContent: React.FC<StepContentProps> = ({
  content,
  onPress,
  textSize = 'medium',
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  if (content === '') {
    return null
  }

  return (
    <CardPressable
      style={onPress && styles.pressArea}
      onPress={onPress}
      accessibilityLabel={content}
      accessibilityHint={t('common.cards.openStepHint')}
    >
      <Text style={[styles.content, styles[textSize]]}>{content}</Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Reaches into the card's own spacing, so one line of text is a 44px press area.
    pressArea: {
      marginVertical: -theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    content: {
      ...theme.typography.body,
      color: theme.colors.primaryText,
    },
    medium: {},
    large: {
      fontSize: 16,
      lineHeight: 24,
    },
    xlarge: {
      fontSize: 18,
      lineHeight: 28,
    },
  })
