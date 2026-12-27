import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

export const DiscoverHeader: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('discover.screenTitle')}
      </Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      minHeight: 52,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    title: {
      ...theme.typography.logo,
      color: theme.colors.primaryText,
    },
  })
