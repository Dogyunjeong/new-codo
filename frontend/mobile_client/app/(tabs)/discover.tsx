import { useRouter } from 'expo-router'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useToast } from '../../src/components/common/Toast'
import { CategoryPillRow } from '../../src/components/discover/CategoryPillRow'
import { DiscoverAnnouncement } from '../../src/components/discover/DiscoverAnnouncement'
import { DiscoverContentView } from '../../src/components/discover/DiscoverContentView'
import { DiscoverHeader } from '../../src/components/discover/DiscoverHeader'
import { OpenSearchButton } from '../../src/components/discover/OpenSearchButton'
import { Theme } from '../../src/constants/theme'
import { useCategoryParam } from '../../src/hooks/discover/useCategoryParam'
import { useDiscoverContent } from '../../src/hooks/discover/useDiscoverContent'
import { useThemedStyles } from '../../src/hooks/useThemedStyles'

export default function DiscoverScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { showToast } = useToast()
  const styles = useThemedStyles(createStyles)
  const { category, setCategory } = useCategoryParam()

  const handleRefreshFailed = useCallback(
    () => showToast({ message: t('discover.refreshFailed'), variant: 'error' }),
    [showToast, t],
  )

  const { state, isRefreshing, refresh, retry } = useDiscoverContent({
    category,
    onRefreshFailed: handleRefreshFailed,
  })

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <DiscoverHeader />
      <OpenSearchButton onPress={() => router.push('/search')} />
      <CategoryPillRow selectedCategory={category} onCategoryPress={setCategory} />
      <DiscoverContentView
        category={category}
        state={state}
        isRefreshing={isRefreshing}
        onRefresh={refresh}
        onRetry={retry}
      />
      <DiscoverAnnouncement category={category} state={state} />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
