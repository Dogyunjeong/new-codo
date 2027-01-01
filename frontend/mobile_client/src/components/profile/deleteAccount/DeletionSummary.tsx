import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text, View } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'

const GONE_ITEM_KEYS = [
  'profile.deleteAccount.gone.login',
  'profile.deleteAccount.gone.profile',
  'profile.deleteAccount.gone.journeys',
  'profile.deleteAccount.gone.activity',
  'profile.deleteAccount.gone.people',
] as const

/** What goes for good, and what stays on record. */
export const DeletionSummary: React.FC = () => {
  const { t } = useTranslation()
  const styles = useThemedStyles(createStyles)

  return (
    <>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('profile.deleteAccount.gone.title')}
        </Text>
        {GONE_ITEM_KEYS.map((itemKey) => (
          <View key={itemKey} style={styles.item}>
            <Text aria-hidden style={styles.text}>
              •
            </Text>
            <Text style={[styles.text, styles.itemText]}>{t(itemKey)}</Text>
          </View>
        ))}
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.title}>
          {t('profile.deleteAccount.kept.title')}
        </Text>
        <Text style={styles.text}>{t('profile.deleteAccount.kept.message')}</Text>
        <Text style={styles.text}>{t('profile.deleteAccount.kept.quotes')}</Text>
      </View>
    </>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: {
      gap: theme.spacing.sm,
    },
    title: {
      ...theme.typography.button,
      color: theme.colors.primaryText,
    },
    item: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    text: {
      ...theme.typography.body,
      color: theme.colors.secondaryText,
    },
    itemText: {
      flex: 1,
    },
  })
