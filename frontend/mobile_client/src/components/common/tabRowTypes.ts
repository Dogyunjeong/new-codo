interface TabRowTab<TabId extends string> {
  id: TabId
  label: string
  testID?: string
}

export interface TabRowProps<TabId extends string> {
  tabs: readonly TabRowTab<TabId>[]
  activeTab: TabId
  onTabPress: (tabId: TabId) => void
  testID?: string
}
