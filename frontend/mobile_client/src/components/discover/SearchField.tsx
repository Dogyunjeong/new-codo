import { FontAwesome6 } from '@expo/vector-icons'
import React, { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { searchTestIds } from './discoverTestIds'

export interface SearchFieldProps {
  text: string
  onChangeText: (text: string) => void
  onSubmit: () => void
}

/** As long as the longest thing it can find, a journey title. */
const MAX_TEXT_LENGTH = 100

export const SearchField: React.FC<SearchFieldProps> = ({ text, onChangeText, onSubmit }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const inputRef = useRef<TextInput>(null)
  const [isFocused, setIsFocused] = useState(false)

  const handleClearPress = () => {
    onChangeText('')
    // In a browser, pressing the button takes the focus out of the field.
    inputRef.current?.focus()
  }

  return (
    <View style={[styles.field, isFocused && styles.focusedField]}>
      <FontAwesome6 name="magnifying-glass" size={14} color={theme.colors.primaryText} solid />
      <TextInput
        ref={inputRef}
        testID={searchTestIds.input}
        value={text}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmit}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        role="searchbox"
        accessibilityLabel={t('discover.search.fieldLabel')}
        placeholder={t('discover.search.placeholder')}
        placeholderTextColor={theme.colors.secondaryText}
        keyboardAppearance={theme.colorScheme}
        enterKeyHint="search"
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        maxLength={MAX_TEXT_LENGTH}
        style={styles.input}
      />
      {text !== '' && (
        <Pressable
          testID={searchTestIds.clearButton}
          onPress={handleClearPress}
          accessibilityRole="button"
          accessibilityLabel={t('discover.search.clear')}
          style={({ pressed }) => [styles.clearButton, pressed && styles.pressedClearButton]}
        >
          <FontAwesome6 name="circle-xmark" size={16} color={theme.colors.secondaryText} solid />
        </Pressable>
      )}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    field: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      paddingLeft: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    focusedField: {
      borderColor: theme.colors.primary,
    },
    input: {
      ...theme.typography.body,
      // Safari on iPhone zooms the page into fields with text smaller than 16px.
      fontSize: 16,
      // A line height pushes the text of a one-line field off centre on iOS.
      lineHeight: undefined,
      flex: 1,
      minWidth: 0,
      alignSelf: 'stretch',
      paddingVertical: 0,
      color: theme.colors.primaryText,
      // The field's border shows the focus instead of the browser's outline.
      // Browsers ignore the width of their default outline style, so set both.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
    clearButton: {
      width: 44,
      // The field's border takes 1px above and below.
      height: 42,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressedClearButton: {
      opacity: 0.7,
    },
  })
