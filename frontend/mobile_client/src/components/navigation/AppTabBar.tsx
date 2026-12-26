import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Theme } from '../../constants/theme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { AddStepButton } from './AddStepButton'
import { AppTabBarItem } from './AppTabBarItem'
import { AppTab, TABS_AFTER_ADD_STEP, TABS_BEFORE_ADD_STEP } from './appTabs'

export const AppTabBar: React.FC<BottomTabBarProps> = ({ state, navigation, insets }) => {
  const styles = useThemedStyles(createStyles)
  const activeRoute = state.routes[state.index]

  const handleTabPress = (tab: AppTab) => {
    const route = state.routes.find(({ name }) => name === tab.routeName)

    if (!route) {
      return
    }

    // Screens listen for `tabPress`, for example to scroll back to the top.
    const tabPressEvent = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    })

    if (route.key === activeRoute.key || tabPressEvent.defaultPrevented) {
      return
    }

    navigation.navigate(route.name, route.params)
  }

  const renderTab = (tab: AppTab) => (
    <AppTabBarItem
      key={tab.routeName}
      tab={tab}
      isActive={activeRoute.name === tab.routeName}
      onPress={() => handleTabPress(tab)}
    />
  )

  return (
    <View style={[styles.tabBar, { paddingBottom: insets.bottom }]}>
      {TABS_BEFORE_ADD_STEP.map(renderTab)}
      <AddStepButton />
      {TABS_AFTER_ADD_STEP.map(renderTab)}
    </View>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    tabBar: {
      flexDirection: 'row',
      minHeight: 68,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
  })
