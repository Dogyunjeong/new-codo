import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native'
import { fontFamilies, Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'

interface AuthBrandProps {
  style?: StyleProp<ViewStyle>
}

export const AuthBrand: React.FC<AuthBrandProps> = ({ style }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <View style={style}>
      <Text accessibilityRole="header" style={styles.appName}>
        {t('common.appName')}
      </Text>
      <Text style={styles.tagline}>{t('auth.tagline')}</Text>
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    appName: {
      fontFamily: fontFamilies.regular,
      fontSize: 28,
      lineHeight: 36,
      textAlign: 'center',
      color: theme.colors.primaryText,
    },
    tagline: {
      ...theme.typography.body,
      marginTop: theme.spacing.xs,
      textAlign: 'center',
      color: theme.colors.secondaryText,
    },
  })
