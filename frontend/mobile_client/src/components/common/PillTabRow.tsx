import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { Pill } from './Pill'
import { TabRowProps } from './tabRowTypes'
import { useScrollToActivePill } from './useScrollToActivePill'

/** Filters a list. The row scrolls sideways when the pills don't fit. */
export const PillTabRow = <TabId extends string>({
  tabs,
  activeTab,
  onTabPress,
  testID,
}: TabRowProps<TabId>) => {
  const styles = useThemedStyles(createStyles)
  const { scrollViewRef, scrollViewProps, setPillPlace } = useScrollToActivePill(activeTab)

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
        {tabs.map((tab) => (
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
        ))}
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
  })
