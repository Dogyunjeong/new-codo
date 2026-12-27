import { UserSummary } from '@base/shared-types'
import React from 'react'
import { FlatList, RefreshControl, StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { FollowListEmpty } from './FollowListEmpty'
import { FollowListTab } from './followListTypes'
import { FollowPersonRow } from './FollowPersonRow'
import { followTestIds } from './followTestIds'

interface FollowPeopleListProps {
  tab: FollowListTab
  people: UserSummary[]
  followedUserIds: ReadonlySet<string>
  ownUserId: string | undefined
  isOwnList: boolean
  isRefreshing: boolean
  onRefresh: () => void
}

export const FollowPeopleList: React.FC<FollowPeopleListProps> = ({
  tab,
  people,
  followedUserIds,
  ownUserId,
  isOwnList,
  isRefreshing,
  onRefresh,
}) => {
  const navigation = useProfileNavigation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  const openProfile = (userId: string) => {
    if (userId === ownUserId) {
      navigation.openOwnProfileTab()
      return
    }

    navigation.openProfile(userId)
  }

  return (
    <FlatList
      testID={followTestIds.list}
      data={people}
      keyExtractor={(person) => person.userId}
      renderItem={({ item: person }) => (
        <FollowPersonRow
          person={person}
          isOwnRow={person.userId === ownUserId}
          isFollowing={followedUserIds.has(person.userId)}
          onPress={() => openProfile(person.userId)}
        />
      )}
      ListEmptyComponent={<FollowListEmpty tab={tab} isOwnList={isOwnList} />}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.secondaryText}
        />
      }
      contentContainerStyle={styles.content}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    // Lets the empty state fill the screen, where it can still be pulled down.
    content: {
      flexGrow: 1,
      paddingVertical: theme.spacing.sm,
    },
  })
