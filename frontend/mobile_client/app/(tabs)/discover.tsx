import { useRouter } from 'expo-router'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { ScreenFrame } from '../../src/components/common/ScreenFrame'
import { useToast } from '../../src/components/common/Toast'
import { CategoryPillRow } from '../../src/components/discover/CategoryPillRow'
import { DiscoverAnnouncement } from '../../src/components/discover/DiscoverAnnouncement'
import { DiscoverContentView } from '../../src/components/discover/DiscoverContentView'
import { OpenSearchButton } from '../../src/components/discover/OpenSearchButton'
import { TabHeader } from '../../src/components/navigation/TabHeader'
import { useCategoryParam } from '../../src/hooks/discover/useCategoryParam'
import { useDiscoverContent } from '../../src/hooks/discover/useDiscoverContent'

export default function DiscoverScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { showToast } = useToast()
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
    <ScreenFrame edges={['top', 'left', 'right']}>
      <TabHeader title={t('discover.screenTitle')} />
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
    </ScreenFrame>
  )
}
