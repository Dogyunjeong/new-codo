import React, { Ref, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { IconButton } from './IconButton'
import { TextFieldFooter } from './TextFieldFooter'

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
  /** Changes the bordered box around the input, such as its height or corners. */
  inputContainerStyle?: StyleProp<ViewStyle>
  ref?: Ref<TextInput>
}

export const TextField: React.FC<TextFieldProps> = ({
  label,
  errorMessage,
  helperText,
  isPassword = false,
  showCharacterCount = false,
  containerStyle,
  inputContainerStyle,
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
  const characterCount =
    showCharacterCount && maxLength !== undefined
      ? { used: (value ?? typedText).length, maxLength }
      : undefined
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
          inputContainerStyle,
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

      <TextFieldFooter
        messageId={messageId}
        message={message}
        isError={Boolean(errorMessage)}
        fieldTestID={testID}
        characterCount={characterCount}
      />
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
  })
