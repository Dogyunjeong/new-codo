import { FontAwesome6 } from '@expo/vector-icons'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, TextInput, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { createInputTextStyle } from '../common/inputTextStyle'
import { createSearchFieldStyle } from '../common/searchFieldStyle'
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
      ...createSearchFieldStyle(theme),
      justifyContent: 'center',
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
      ...createInputTextStyle(theme),
      minHeight: 42,
      paddingLeft: 38,
      paddingRight: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.borderRadius.full,
    },
  })
