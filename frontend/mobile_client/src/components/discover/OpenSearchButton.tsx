import { FontAwesome6 } from '@expo/vector-icons'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CardPressable } from '../cards/CardPressable'
import { discoverTestIds } from './discoverTestIds'

interface OpenSearchButtonProps {
  onPress: () => void
}

/** Looks like a search field; the real one is on the Search screen it opens. */
export const OpenSearchButton: React.FC<OpenSearchButtonProps> = ({ onPress }) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)
  const label = t('discover.searchBar')

  return (
    <CardPressable
      testID={discoverTestIds.searchButton}
      onPress={onPress}
      accessibilityLabel={label}
      style={styles.button}
    >
      <FontAwesome6 name="magnifying-glass" size={16} color={theme.colors.secondaryText} solid />
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
    </CardPressable>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      minHeight: 44,
      marginTop: theme.spacing.md,
      marginBottom: theme.spacing.xs,
      marginHorizontal: theme.spacing.lg,
      paddingHorizontal: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadius.full,
    },
    label: {
      ...theme.typography.body,
      flexShrink: 1,
      fontSize: 16,
      lineHeight: 22,
      color: theme.colors.secondaryText,
    },
  })
