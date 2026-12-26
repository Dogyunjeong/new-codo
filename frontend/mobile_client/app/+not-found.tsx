import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '../src/components/common/EmptyState'
import { Theme } from '../src/constants/theme'
import { useThemedStyles } from '../src/hooks/useThemedStyles'

export default function NotFoundRoute() {
  const { t } = useTranslation()
  const router = useRouter()
  const styles = useThemedStyles(createStyles)

  return (
    <SafeAreaView style={styles.container}>
      <EmptyState
        title={t('common.notFound.title')}
        message={t('common.notFound.message')}
        actionLabel={t('common.actions.goHome')}
        onActionPress={() => router.replace('/')}
      />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
    },
  })
