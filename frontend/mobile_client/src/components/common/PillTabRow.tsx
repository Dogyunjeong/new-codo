import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from './Pill'
import { TabRowProps } from './tabBarTypes'
import { useScrollToActivePill } from './useScrollToActivePill'

interface PillTabRowProps<TabId extends string> extends TabRowProps<TabId> {
  scrollable: boolean
}

export const PillTabRow = <TabId extends string>({
  tabs,
  activeTab,
  onTabPress,
  scrollable,
  testID,
}: PillTabRowProps<TabId>) => {
  const styles = useThemedStyles(createStyles)

  const { scrollViewRef, scrollViewProps, setPillPlace } = useScrollToActivePill(activeTab)

  const pills = tabs.map((tab) => (
    <Pill
      key={tab.id}
      onLayout={({ nativeEvent }) => setPillPlace(tab.id, nativeEvent.layout)}
      testID={tab.testID}
      label={tab.label}
      size="medium"
      active={tab.id === activeTab}
      onPress={() => onTabPress(tab.id)}
      accessibilityRole="tab"
    />
  ))

  if (!scrollable) {
    return (
      <View testID={testID} accessibilityRole="tablist" style={[styles.row, styles.wrappingRow]}>
        {pills}
      </View>
    )
  }

  return (
    <ScrollView
      ref={scrollViewRef}
      {...scrollViewProps}
      testID={testID}
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.scrollView}
    >
      <View accessibilityRole="tablist" style={styles.row}>
        {pills}
      </View>
    </ScrollView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    scrollView: {
      // Without this the row stretches over the free height of a column.
      flexGrow: 0,
      flexShrink: 0,
    },
    row: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      // Leaves room for the pills' touch areas, which end at the row's edge.
      paddingVertical: 7,
    },
    wrappingRow: {
      flexWrap: 'wrap',
      rowGap: 14,
    },
  })
