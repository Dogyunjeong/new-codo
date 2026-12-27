import type { TFunction } from 'i18next'
import type { CategoryFilter } from './discoverTypes'

export const getCategoryFilterLabel = (category: CategoryFilter, t: TFunction): string => {
  if (category === 'all') {
    return t('discover.allCategories')
  }

  return t(`common.categories.${category}`)
}
