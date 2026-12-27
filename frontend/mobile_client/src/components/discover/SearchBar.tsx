import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Button } from '../common/Button'
import { searchTestIds } from './discoverTestIds'
import { SearchField, SearchFieldProps } from './SearchField'

interface SearchBarProps extends SearchFieldProps {
  onCancelPress: () => void
}

export const SearchBar: React.FC<SearchBarProps> = ({ onCancelPress, ...fieldProps }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View accessibilityRole="search" style={styles.bar}>
      <SearchField {...fieldProps} />
      <Button
        testID={searchTestIds.cancelButton}
        title={t('common.actions.cancel')}
        variant="ghost"
        onPress={onCancelPress}
        style={styles.cancelButton}
      />
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      minHeight: 56,
      paddingLeft: theme.spacing.lg,
      paddingRight: theme.spacing.sm,
    },
    cancelButton: {
      paddingHorizontal: theme.spacing.sm,
    },
  })
