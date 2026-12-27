import type { UserSummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { FlatList, RefreshControl, StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useTheme } from '../../../hooks/useTheme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { BlockedPeopleEmpty } from './BlockedPeopleEmpty'
import { BlockedPersonRow } from './BlockedPersonRow'
import { blockingTestIds } from './blockingTestIds'

interface BlockedPeopleListProps {
  people: UserSummary[]
  /** Somebody was unblocked since the list opened. */
  isSomeoneUnblocked: boolean
  /** The row that moved into the place of the one that was unblocked last */
  focusedUserId: string | undefined
  isRefreshing: boolean
  onRefresh: () => void
  onUnblockPress: (person: UserSummary) => void
}

export const BlockedPeopleList: React.FC<BlockedPeopleListProps> = ({
  people,
  isSomeoneUnblocked,
  focusedUserId,
  isRefreshing,
  onRefresh,
  onUnblockPress,
}) => {
  const { t } = useTranslation()
  const theme = useTheme()
  const styles = useThemedStyles(createStyles)

  return (
    <FlatList
      testID={blockingTestIds.peopleList}
      accessibilityLabel={t('profile.blocking.listLabel')}
      data={people}
      keyExtractor={(person) => person.userId}
      renderItem={({ item: person }) => (
        <BlockedPersonRow
          person={person}
          takesFocus={person.userId === focusedUserId}
          onUnblockPress={onUnblockPress}
        />
      )}
      ListHeaderComponent={
        people.length > 0 ? (
          <Text style={styles.explanation}>{t('profile.blocking.explanation')}</Text>
        ) : null
      }
      ListEmptyComponent={<BlockedPeopleEmpty takesFocus={isSomeoneUnblocked} />}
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
      paddingBottom: theme.spacing.sm,
    },
    explanation: {
      ...theme.typography.body,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.secondaryText,
    },
  })
