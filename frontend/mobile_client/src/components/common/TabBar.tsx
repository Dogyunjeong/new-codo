import React from 'react'
import { PillTabRow } from './PillTabRow'
import { TabRowProps } from './tabBarTypes'
import { UnderlineTabRow } from './UnderlineTabRow'

export type { TabBarTab } from './tabBarTypes'

export interface TabBarProps<TabId extends string = string> extends TabRowProps<TabId> {
  /** `pills` filters a list; `underline` splits a screen into equally wide tabs. */
  variant?: 'pills' | 'underline'
  /** Only for `pills`: underlined tabs always share the full width. */
  scrollable?: boolean
}

export const TabBar = <TabId extends string>({
  variant = 'pills',
  scrollable = true,
  ...tabRowProps
}: TabBarProps<TabId>) => {
  if (variant === 'underline') {
    return <UnderlineTabRow {...tabRowProps} />
  }

  return <PillTabRow {...tabRowProps} scrollable={scrollable} />
}
