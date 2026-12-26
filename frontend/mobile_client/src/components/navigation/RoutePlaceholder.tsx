import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { EmptyState } from '../common/EmptyState'
import { ScreenHeader } from '../common/ScreenHeader'

interface RoutePlaceholderProps {
  title: string
}

/** Holds a route's place until its screen is built. Delete it with the last placeholder. */
export const RoutePlaceholder: React.FC<RoutePlaceholderProps> = ({ title }) => {
  const { t } = useTranslation()
  const router = useRouter()
  const styles = useThemedStyles(createStyles)

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    // A link opened directly in the browser has no earlier screen.
    router.replace('/')
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title={title} onBackPress={handleBackPress} />
      <EmptyState title={t('common.comingSoon.title')} message={t('common.comingSoon.message')} />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
