import type { UserSummary } from '@base/shared-types'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, Text } from 'react-native'
import { Theme } from '../../../constants/theme'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { PeopleList } from '../PeopleList'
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
  const styles = useThemedStyles(createStyles)

  return (
    <PeopleList
      testID={blockingTestIds.peopleList}
      accessibilityLabel={t('profile.blocking.listLabel')}
      people={people}
      renderPerson={(person) => (
        <BlockedPersonRow
          person={person}
          takesFocus={person.userId === focusedUserId}
          onUnblockPress={onUnblockPress}
        />
      )}
      listHeader={
        people.length > 0 ? (
          <Text style={styles.explanation}>{t('profile.blocking.explanation')}</Text>
        ) : null
      }
      emptyNotice={<BlockedPeopleEmpty takesFocus={isSomeoneUnblocked} />}
      isRefreshing={isRefreshing}
      onRefresh={onRefresh}
    />
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    explanation: {
      ...theme.typography.body,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      color: theme.colors.secondaryText,
    },
  })
