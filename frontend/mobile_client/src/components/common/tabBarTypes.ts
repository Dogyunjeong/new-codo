export interface TabBarTab<TabId extends string = string> {
  id: TabId
  label: string
  testID?: string
}

export interface TabRowProps<TabId extends string> {
  tabs: readonly TabBarTab<TabId>[]
  activeTab: TabId
  onTabPress: (tabId: TabId) => void
  testID?: string
}
