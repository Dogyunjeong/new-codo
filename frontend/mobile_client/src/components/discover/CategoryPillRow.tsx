import { JOURNEY_CATEGORIES } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { discoverTestIds } from './discoverTestIds'
import type { CategoryFilter } from './discoverTypes'
import { FilterPillRow } from './FilterPillRow'
import { getCategoryFilterLabel } from './getCategoryFilterLabel'

interface CategoryPillRowProps {
  selectedCategory: CategoryFilter
  onCategoryPress: (category: CategoryFilter) => void
}

const CATEGORY_FILTERS: readonly CategoryFilter[] = ['all', ...JOURNEY_CATEGORIES]

export const CategoryPillRow: React.FC<CategoryPillRowProps> = ({
  selectedCategory,
  onCategoryPress,
}) => {
  const { t } = useTranslation()

  return (
    <FilterPillRow
      filters={CATEGORY_FILTERS}
      selectedFilter={selectedCategory}
      onFilterPress={onCategoryPress}
      getLabel={(category) => getCategoryFilterLabel(category, t)}
      getPillTestID={discoverTestIds.categoryPill}
      accessibilityLabel={t('discover.categoriesLabel')}
    />
  )
}
