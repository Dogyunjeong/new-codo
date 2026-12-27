import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AuthHeading } from './AuthHeading'

interface AuthBrandProps {
  style?: StyleProp<ViewStyle>
}

export const AuthBrand: React.FC<AuthBrandProps> = ({ style }) => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <AuthHeading title={t('common.appName')} lead={t('auth.tagline')} style={[styles.brand, style]} />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    brand: {
      gap: theme.spacing.xs,
    },
  })
