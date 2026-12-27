import type { TFunction } from 'i18next'
import type { CategoryFilter } from './discoverTypes'
import { getCategoryFilterLabel } from './getCategoryFilterLabel'

export const getDiscoverEmptyTitle = (category: CategoryFilter, t: TFunction): string => {
  if (category === 'all') {
    return t('discover.empty.titleAll')
  }

  return t('discover.empty.title', { category: getCategoryFilterLabel(category, t) })
}
