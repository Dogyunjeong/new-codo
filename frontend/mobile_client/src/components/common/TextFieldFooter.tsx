import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface CharacterCount {
  used: number
  maxLength: number
}

interface TextFieldFooterProps {
  /** Lets the field name this message as its description. */
  messageId: string
  message?: string
  isError: boolean
  /** The field's own testID */
  fieldTestID?: string
  characterCount?: CharacterCount
}

/** The line below a TextField: help or an error, and how much of the space is used. */
export const TextFieldFooter: React.FC<TextFieldFooterProps> = ({
  messageId,
  message,
  isError,
  fieldTestID,
  characterCount,
}) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  if (!message && !characterCount) {
    return null
  }

  return (
    <View style={styles.footer}>
      <Text
        key={isError ? 'error' : 'helper'}
        id={messageId}
        testID={isError && fieldTestID ? `${fieldTestID}-error` : undefined}
        accessibilityRole={isError ? 'alert' : undefined}
        aria-live={isError ? 'polite' : undefined}
        style={[styles.message, isError && styles.errorMessage]}
      >
        {message}
      </Text>
      {characterCount && (
        <Text
          style={styles.characterCount}
          accessibilityLabel={t('common.characterCount', {
            used: characterCount.used,
            maxLength: characterCount.maxLength,
          })}
        >
          {`${characterCount.used}/${characterCount.maxLength}`}
        </Text>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    footer: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: theme.spacing.md,
      marginTop: theme.spacing.sm,
    },
    message: {
      ...theme.typography.caption,
      flex: 1,
      color: theme.colors.secondaryText,
    },
    errorMessage: {
      color: theme.colors.danger,
    },
    characterCount: {
      ...theme.typography.caption,
      color: theme.colors.secondaryText,
    },
  })
