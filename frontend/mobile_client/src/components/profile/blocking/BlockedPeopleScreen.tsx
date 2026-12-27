import type { UserSummary } from '@base/shared-types'
import { useRouter } from 'expo-router'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Theme } from '../../../constants/theme'
import { useBlockedPeople } from '../../../hooks/profile/useBlockedPeople'
import { useThemedStyles } from '../../../hooks/useThemedStyles'
import { ConfirmDialog, ErrorState, ScreenHeader } from '../../common'
import { getPersonName } from '../../feed/personNames'
import { FollowListSkeleton } from '../follow/FollowListSkeleton'
import { BlockedPeopleList } from './BlockedPeopleList'
import { blockingTestIds } from './blockingTestIds'

/** The row below the person's, or the one above when they are the last. */
const findNeighbour = (
  people: UserSummary[],
  { userId }: UserSummary,
): UserSummary | undefined => {
  const personIndex = people.findIndex((person) => person.userId === userId)
  return people[personIndex + 1] ?? people[personIndex - 1]
}

export const BlockedPeopleScreen: React.FC = () => {
  const { t } = useTranslation()
  const router = useRouter()
  const styles = useThemedStyles(createStyles)
  const { blockedPeople, hasLoadFailed, retry, isRefreshing, refresh, unblock } =
    useBlockedPeople()
  // The person stays after the dialog closes, so it keeps its text while it fades out.
  const [personToUnblock, setPersonToUnblock] = useState<UserSummary>()
  const [isAskingToUnblock, setIsAskingToUnblock] = useState(false)
  const [isSomeoneUnblocked, setIsSomeoneUnblocked] = useState(false)
  const [focusedUserId, setFocusedUserId] = useState<string>()

  const handleBackPress = () => {
    if (router.canGoBack()) {
      router.back()
      return
    }

    // A link opened directly in the browser has no earlier screen.
    router.replace('/settings')
  }

  const askToUnblock = (person: UserSummary) => {
    setPersonToUnblock(person)
    setIsAskingToUnblock(true)
    setFocusedUserId(undefined)
  }

  const handleUnblockConfirm = () => {
    setIsAskingToUnblock(false)

    if (!personToUnblock || !blockedPeople) {
      return
    }

    setIsSomeoneUnblocked(true)
    setFocusedUserId(findNeighbour(blockedPeople, personToUnblock)?.userId)
    unblock(personToUnblock)
  }

  const renderPeople = () => {
    if (blockedPeople) {
      return (
        <BlockedPeopleList
          people={blockedPeople}
          isSomeoneUnblocked={isSomeoneUnblocked}
          focusedUserId={focusedUserId}
          isRefreshing={isRefreshing}
          onRefresh={refresh}
          onUnblockPress={askToUnblock}
        />
      )
    }

    if (hasLoadFailed) {
      return (
        <ErrorState
          title={t('profile.blocking.loadError')}
          onRetry={retry}
          testID={blockingTestIds.loadError}
        />
      )
    }

    // The same rows as in a follow list: a person with a button.
    return <FollowListSkeleton />
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader
        testID={blockingTestIds.peopleHeader}
        title={t('profile.blocking.title')}
        onBackPress={handleBackPress}
      />
      {renderPeople()}
      <ConfirmDialog
        isVisible={isAskingToUnblock}
        title={t('profile.blocking.unblockDialog.title', {
          name: personToUnblock ? getPersonName(personToUnblock) : '',
        })}
        message={t('profile.blocking.unblockDialog.message')}
        confirmLabel={t('profile.blocking.unblock')}
        onConfirm={handleUnblockConfirm}
        onCancel={() => setIsAskingToUnblock(false)}
        testID={blockingTestIds.unblockDialog}
      />
    </SafeAreaView>
  )
}

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
  })
