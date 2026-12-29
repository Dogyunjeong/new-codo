import type { UserSummary } from '@base/shared-types'
import React, { ReactElement } from 'react'
import { FlatList, RefreshControl, StyleProp, StyleSheet, ViewStyle } from 'react-native'
import { Theme } from '../../constants/theme'
import { useTheme } from '../../hooks/useTheme'
import { useThemedStyles } from '../../hooks/useThemedStyles'
import { renderPullToRefreshScroll } from '../common/renderPullToRefreshScroll'

interface PeopleListProps {
  people: UserSummary[]
  renderPerson: (person: UserSummary) => ReactElement
  listHeader?: ReactElement | null
  emptyNotice: ReactElement
  isRefreshing: boolean
  onRefresh: () => void
  contentStyle?: StyleProp<ViewStyle>
  testID: string
  accessibilityLabel?: string
}

/** A scrolling list of people that can be pulled down to load it again. */
export const PeopleList: React.FC<PeopleListProps> = ({
  people,
  renderPerson,
  listHeader,
  emptyNotice,
  isRefreshing,
  onRefresh,
  contentStyle,
  testID,
  accessibilityLabel,
}) => {
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <FlatList
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      data={people}
      keyExtractor={(person) => person.userId}
      renderItem={({ item: person }) => renderPerson(person)}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={emptyNotice}
      renderScrollComponent={renderPullToRefreshScroll}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.secondaryText}
        />
      }
      contentContainerStyle={[styles.content, contentStyle]}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Lets the empty state fill the screen, where it can still be pulled down.
    content: {
      flexGrow: 1,
      paddingBottom: theme.spacing.sm,
    },
  })
