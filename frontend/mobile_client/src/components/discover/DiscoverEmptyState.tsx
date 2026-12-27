import { useRouter } from 'expo-router'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../common/EmptyState'
import { discoverTestIds } from './discoverTestIds'
import type { CategoryFilter } from './discoverTypes'
import { getDiscoverEmptyTitle } from './getDiscoverEmptyTitle'

interface DiscoverEmptyStateProps {
  category: CategoryFilter
}

export const DiscoverEmptyState: React.FC<DiscoverEmptyStateProps> = ({ category }) => {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <EmptyState
      testID={discoverTestIds.emptyState}
      title={getDiscoverEmptyTitle(category, t)}
      message={t('discover.empty.message')}
      actionLabel={t('discover.empty.action')}
      onActionPress={() => router.push('/journey-form')}
    />
  )
}
