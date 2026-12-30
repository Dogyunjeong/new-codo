import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { MAX_TEXT_GROWTH_IN_BARS } from '../../constants/textGrowth'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { TabRowProps } from './tabRowTypes'

/** Splits a screen into equally wide tabs. */
export const UnderlineTabRow = <TabId extends string>({
  tabs,
  activeTab,
  onTabPress,
  testID,
}: TabRowProps<TabId>) => {
  const styles = useThemedStyles(createStyles, MAX_TEXT_GROWTH_IN_BARS)

  return (
    <View testID={testID} accessibilityRole="tablist" style={styles.row}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab

        return (
          <Pressable
            key={tab.id}
            testID={tab.testID}
            onPress={() => onTabPress(tab.id)}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            aria-selected={isActive}
            style={({ pressed }) => [
              styles.tab,
              isActive && styles.activeTab,
              pressed && styles.pressedTab,
            ]}
          >
            <Text style={[styles.label, isActive && styles.activeLabel]} numberOfLines={1}>
              {tab.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    tab: {
      flex: 1,
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xs,
      borderBottomWidth: 2,
      borderBottomColor: 'transparent',
    },
    activeTab: {
      borderBottomColor: theme.colors.primary,
    },
    pressedTab: {
      opacity: 0.7,
    },
    label: {
      ...theme.typography.button,
      color: theme.colors.secondaryText,
    },
    activeLabel: {
      color: theme.colors.primaryText,
    },
  })
