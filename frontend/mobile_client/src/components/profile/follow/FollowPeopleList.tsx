import { UserSummary } from '@base/shared-types'
import React from 'react'
import { StyleSheet } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useProfileNavigation } from '../../../hooks/profile/useProfileNavigation'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { PeopleList } from '../PeopleList'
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
  const styles = useThemedStyles(createStyles)

  const openProfile = (userId: string) => {
    if (userId === ownUserId) {
      navigation.openOwnProfileTab()
      return
    }

    navigation.openProfile(userId)
  }

  return (
    <PeopleList
      testID={followTestIds.list}
      people={people}
      renderPerson={(person) => (
        <FollowPersonRow
          person={person}
          isOwnRow={person.userId === ownUserId}
          isFollowing={followedUserIds.has(person.userId)}
          onPress={() => openProfile(person.userId)}
        />
      )}
      emptyNotice={<FollowListEmpty tab={tab} isOwnList={isOwnList} />}
      isRefreshing={isRefreshing}
      onRefresh={onRefresh}
      contentStyle={styles.content}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    content: {
      paddingTop: theme.spacing.sm,
    },
  })
