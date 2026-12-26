import React, { Ref, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from './IconButton'

export interface TextFieldProps extends TextInputProps {
  label?: string
  /** Replaces the helper text and marks the field as invalid. */
  errorMessage?: string
  helperText?: string
  /** Hides the text and adds a button that shows it. */
  isPassword?: boolean
  /** Shows how much of `maxLength` is used. */
  showCharacterCount?: boolean
  containerStyle?: StyleProp<ViewStyle>
  ref?: Ref<TextInput>
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  errorMessage,
  helperText,
  isPassword = false,
  showCharacterCount = false,
  containerStyle,
  style,
  value,
  defaultValue,
  maxLength,
  multiline = false,
  editable = true,
  accessibilityLabel = label,
  testID,
  onChangeText,
  onFocus,
  onBlur,
  ...textInputProps
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const messageId = useId()
  const [isFocused, setIsFocused] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  // Counts the characters of a field that is used without `value`.
  const [typedText, setTypedText] = useState(defaultValue ?? '')

  const message = errorMessage || helperText
  const characterCount = (value ?? typedText).length
  const isCharacterCountShown = showCharacterCount && maxLength !== undefined
  const passwordInputProps: TextInputProps = isPassword
    ? { secureTextEntry: !isPasswordVisible, autoCapitalize: 'none', autoCorrect: false }
    : {}

  const handleChangeText = (text: string) => {
    setTypedText(text)
    onChangeText?.(text)
  }

  const handleFocus: TextInputProps['onFocus'] = (event) => {
    setIsFocused(true)
    onFocus?.(event)
  }

  const handleBlur: TextInputProps['onBlur'] = (event) => {
    setIsFocused(false)
    onBlur?.(event)
  }

  return (
    <View style={containerStyle}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          !editable && styles.readOnlyInputContainer,
          isFocused && styles.focusedInputContainer,
          Boolean(errorMessage) && styles.invalidInputContainer,
        ]}
      >
        <TextInput
          placeholderTextColor={theme.colors.secondaryText}
          keyboardAppearance={theme.colorScheme}
          accessibilityHint={message}
          {...passwordInputProps}
          {...textInputProps}
          testID={testID}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          multiline={multiline}
          editable={editable}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={accessibilityLabel}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={message ? messageId : undefined}
          style={[styles.input, multiline && styles.multilineInput, style]}
        />
        {isPassword && (
          <IconButton
            testID={testID && `${testID}-password-toggle`}
            iconName={isPasswordVisible ? 'eye-slash' : 'eye'}
            accessibilityLabel={t(
              isPasswordVisible ? 'common.actions.hidePassword' : 'common.actions.showPassword'
            )}
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          />
        )}
      </View>

      {(message || isCharacterCountShown) && (
        <View style={styles.footer}>
          <Text
            key={errorMessage ? 'error' : 'helper'}
            id={messageId}
            testID={errorMessage && testID && `${testID}-error`}
            accessibilityRole={errorMessage ? 'alert' : undefined}
            aria-live={errorMessage ? 'polite' : undefined}
            style={[styles.message, Boolean(errorMessage) && styles.errorMessage]}
          >
            {message}
          </Text>
          {isCharacterCountShown && (
            <Text
              style={styles.characterCount}
              accessibilityLabel={t('common.characterCount', { used: characterCount, maxLength })}
            >
              {`${characterCount}/${maxLength}`}
            </Text>
          )}
        </View>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    label: {
      ...theme.typography.button,
      marginBottom: theme.spacing.sm,
      color: theme.colors.primaryText,
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 48,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.lg,
      backgroundColor: theme.colors.background,
    },
    readOnlyInputContainer: {
      backgroundColor: theme.colors.surfaceMuted,
    },
    focusedInputContainer: {
      borderColor: theme.colors.primary,
    },
    invalidInputContainer: {
      borderColor: theme.colors.danger,
    },
    input: {
      ...theme.typography.body,
      // Safari on iPhone zooms the page into fields with text smaller than 16px.
      fontSize: 16,
      // A line height pushes the text of a one-line field off centre on iOS.
      lineHeight: undefined,
      flex: 1,
      minWidth: 0,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      color: theme.colors.primaryText,
      // The container's border shows the focus instead of the browser's outline.
      // Browsers ignore the width of their default outline style, so set both.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
    multilineInput: {
      minHeight: 96,
      lineHeight: 22,
      textAlignVertical: 'top',
    },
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
