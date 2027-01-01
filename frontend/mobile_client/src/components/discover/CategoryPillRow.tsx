import { JOURNEY_CATEGORIES } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useScrollSelectedPillToMiddle } from '../../hooks/discover/useScrollSelectedPillToMiddle'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CategoryPill } from './CategoryPill'
import { discoverTestIds } from './discoverTestIds'
import type { CategoryFilter } from './discoverTypes'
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
  const styles = useThemedStyles(createStyles)
  const { scrollViewRef, onRowLayout, onPillLayout } =
    useScrollSelectedPillToMiddle(selectedCategory)

  return (
    <ScrollView
      ref={scrollViewRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={onRowLayout}
      style={styles.scrollView}
    >
      <View role="group" aria-label={t('discover.categoriesLabel')} style={styles.row}>
        {CATEGORY_FILTERS.map((category) => (
          <View key={category} onLayout={(event) => onPillLayout(category, event)}>
            <CategoryPill
              testID={discoverTestIds.categoryPill(category)}
              label={getCategoryFilterLabel(category, t)}
              isSelected={category === selectedCategory}
              onPress={() => onCategoryPress(category)}
            />
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    scrollView: {
      // Without this the row stretches over the free height of the screen.
      flexGrow: 0,
      flexShrink: 0,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      // The pills' 44pt touch areas already add 7 above and below them.
      paddingBottom: 5,
    },
  })
