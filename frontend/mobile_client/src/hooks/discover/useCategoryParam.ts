import { JOURNEY_CATEGORIES } from '@base/shared-types'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback } from 'react'
import type { CategoryFilter } from '../../components/discover/discoverTypes'

type DiscoverParams = {
  category?: string
}

const toCategoryFilter = (categoryParam?: string): CategoryFilter =>
  JOURNEY_CATEGORIES.find((category) => category === categoryParam) ?? 'all'

/**
 * The chosen category lives only in the route, so a link from Search can choose
 * the same category again after the person picked another pill here.
 */
export const useCategoryParam = () => {
  const router = useRouter()
  const params = useLocalSearchParams<DiscoverParams>()

  const setCategory = useCallback(
    (category: CategoryFilter) => router.setParams({ category }),
    [router],
  )

  return { category: toCategoryFilter(params.category), setCategory }
}
