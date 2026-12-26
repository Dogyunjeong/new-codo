import { Tabs } from 'expo-router'
import { AppTabBar } from '../../src/components/navigation/AppTabBar'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(tabBarProps) => <AppTabBar {...tabBarProps} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="journey" />
      <Tabs.Screen name="profile" />
    </Tabs>
  )
}
