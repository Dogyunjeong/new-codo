import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { ShortenedText } from '../common/ShortenedText'
import { StackedAvatars, StackedPerson } from '../step-line/StackedAvatars'
import { getCardColors } from './cardColors'
import { CardPressable } from './CardPressable'

/** Room for a whole excerpt, which already ends after a whole word. Only its line breaks can need more. */
const MAX_EXCERPT_LINES = 5

interface StepQuoteProps {
  /** Up to three of them show their faces. */
  people: StackedPerson[]
  /** "Inspired by @career_coach_mike" */
  text: string
  /** Empty for a step with only photos, or for several steps */
  excerpt?: string
  onPress?: () => void
  accessibilityHint?: string
  testID?: string
}

/** What other people's steps have to do with the step of a card. */
export const StepQuote: React.FC<StepQuoteProps> = ({
  people,
  text,
  excerpt = '',
  onPress,
  accessibilityHint,
  testID,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <CardPressable
      style={styles.quote}
      onPress={onPress}
      accessibilityLabel={[text, excerpt].filter(Boolean).join('. ')}
      accessibilityHint={accessibilityHint}
      testID={testID}
    >
      <View style={styles.people}>
        <StackedAvatars people={people} isOnInset />
        <Text style={styles.text}>{text}</Text>
      </View>

      {excerpt !== '' && (
        <ShortenedText style={styles.excerpt} maxLines={MAX_EXCERPT_LINES}>
          {t('common.cards.quote', { text: excerpt })}
        </ShortenedText>
      )}
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    quote: {
      gap: theme.spacing.sm,
      padding: theme.spacing.md,
      borderLeftWidth: 4,
      borderLeftColor: getCardColors(theme).insetBar,
      borderRadius: theme.borderRadius.sm,
      backgroundColor: getCardColors(theme).inset,
    },
    people: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    text: {
      ...theme.typography.caption,
      flexShrink: 1,
      color: theme.colors.secondaryText,
    },
    excerpt: {
      ...theme.typography.caption,
      color: theme.colors.primaryText,
    },
  })
