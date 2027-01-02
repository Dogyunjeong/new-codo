import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useScrollSelectedPillToMiddle } from '../../hooks/discover/useScrollSelectedPillToMiddle'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { CategoryPill } from './CategoryPill'

interface FilterPillRowProps<Filter extends string> {
  filters: readonly Filter[]
  selectedFilter: Filter
  onFilterPress: (filter: Filter) => void
  getLabel: (filter: Filter) => string
  getPillTestID: (filter: Filter) => string
  /** Says what the pills filter by, for screen readers */
  accessibilityLabel: string
}

/** A sideways row of pills of which one is selected. */
export const FilterPillRow = <Filter extends string>({
  filters,
  selectedFilter,
  onFilterPress,
  getLabel,
  getPillTestID,
  accessibilityLabel,
}: FilterPillRowProps<Filter>) => {
  const styles = useThemedStyles(createStyles)
  const { scrollViewRef, onRowLayout, onPillLayout } = useScrollSelectedPillToMiddle(selectedFilter)

  return (
    <ScrollView
      ref={scrollViewRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={onRowLayout}
      style={styles.scrollView}
    >
      <View role="group" aria-label={accessibilityLabel} style={styles.row}>
        {filters.map((filter) => (
          <View key={filter} onLayout={(event) => onPillLayout(filter, event)}>
            <CategoryPill
              testID={getPillTestID(filter)}
              label={getLabel(filter)}
              isSelected={filter === selectedFilter}
              onPress={() => onFilterPress(filter)}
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
