import { FontAwesome6 } from '@expo/vector-icons'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createTestIds } from './createTestIds'

interface InspirationSearchFieldProps {
  searchText: string
  onChangeSearchText: (searchText: string) => void
}

/** A pill with a search icon. The common TextField has neither the shape nor room for the icon. */
export const InspirationSearchField: React.FC<InspirationSearchFieldProps> = ({
  searchText,
  onChangeSearchText,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)
  const [isFocused, setIsFocused] = useState(false)

  return (
    <View style={[styles.field, isFocused && styles.focusedField]}>
      <View style={styles.icon} aria-hidden>
        <FontAwesome6 name="magnifying-glass" size={14} color={theme.colors.primaryText} solid />
      </View>
      <TextInput
        testID={createTestIds.inspirationSearchInput}
        value={searchText}
        onChangeText={onChangeSearchText}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={t('create.inspiration.search')}
        placeholderTextColor={theme.colors.secondaryText}
        accessibilityLabel={t('create.inspiration.search')}
        keyboardAppearance={theme.colorScheme}
        inputMode="search"
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        clearButtonMode="while-editing"
        style={styles.input}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    field: {
      minHeight: 44,
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.background,
    },
    focusedField: {
      borderColor: theme.colors.primary,
    },
    // Lies on top of the input, so a tap on the icon also starts typing.
    icon: {
      position: 'absolute',
      zIndex: 1,
      left: 15,
      pointerEvents: 'none',
    },
    input: {
      ...theme.typography.body,
      // Safari on iPhone zooms the page into fields with text smaller than 16px.
      fontSize: 16,
      // A line height pushes the text of a one-line field off centre on iOS.
      lineHeight: undefined,
      minHeight: 42,
      paddingLeft: 38,
      paddingRight: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.full,
      color: theme.colors.primaryText,
      // The border shows the focus instead of the browser's outline.
      outlineStyle: 'solid',
      outlineWidth: 0,
    },
  })
